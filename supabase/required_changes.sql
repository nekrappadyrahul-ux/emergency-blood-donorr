-- BloodConnect demo authentication and five-stage tracking migration
-- Run after the existing Supabase schema.

alter table public.users
  add column if not exists blood_group text,
  add column if not exists age integer,
  add column if not exists city text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.hospitals
  add column if not exists email text;

alter table public.blood_requests
  add column if not exists status_updated_at timestamptz not null default now();

update public.blood_requests
set status = case status
  when 'created' then 'hospital_notified'
  when 'donor_hospital_found' then 'request_approved'
  when 'confirmation_pending' then 'on_the_way'
  when 'fulfilled' then 'completed'
  else status
end
where status in ('created', 'donor_hospital_found', 'confirmation_pending', 'fulfilled');

do $$
begin
  begin
    alter table public.blood_requests drop constraint blood_requests_status_check;
  exception when undefined_object then null;
  end;
  alter table public.blood_requests
    add constraint blood_requests_status_check
    check (status in (
      'requested',
      'hospital_notified',
      'request_approved',
      'on_the_way',
      'completed',
      'cancelled'
    ));
end $$;

do $$
begin
  begin
    alter table public.blood_requests drop constraint blood_requests_urgency_check;
  exception when undefined_object then null;
  end;
  alter table public.blood_requests
    add constraint blood_requests_urgency_check
    check (urgency in ('Normal', 'Urgent', 'Critical'));
end $$;

create or replace function public.find_demo_patient(p_phone text)
returns public.users
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users%rowtype;
begin
  select * into v_user
  from public.users
  where phone = p_phone
  limit 1;
  return v_user;
end;
$$;

create or replace function public.complete_demo_patient(
  p_phone text,
  p_name text,
  p_blood_group text,
  p_age integer,
  p_city text,
  p_latitude double precision,
  p_longitude double precision
)
returns public.users
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users%rowtype;
begin
  select * into v_user
  from public.users
  where phone = p_phone
  limit 1;

  if found then
    update public.users
    set
      name = nullif(trim(p_name), ''),
      blood_group = p_blood_group,
      age = p_age,
      city = p_city,
      latitude = p_latitude,
      longitude = p_longitude,
      role = 'patient',
      verified = true,
      updated_at = now()
    where id = v_user.id
    returning * into v_user;
  else
    insert into public.users (
      name,
      phone,
      blood_group,
      age,
      city,
      latitude,
      longitude,
      role,
      verified
    )
    values (
      trim(p_name),
      p_phone,
      p_blood_group,
      p_age,
      p_city,
      p_latitude,
      p_longitude,
      'patient',
      true
    )
    returning * into v_user;
  end if;

  return v_user;
end;
$$;

create or replace function public.get_demo_patient_requests(p_patient_id uuid)
returns setof public.blood_requests
language sql
security definer
set search_path = public
stable
as $$
  select *
  from public.blood_requests
  where patient_id = p_patient_id
  order by created_at desc;
$$;

create or replace function public.get_demo_hospital_requests(p_hospital_id uuid)
returns setof public.blood_requests
language sql
security definer
set search_path = public
stable
as $$
  select *
  from public.blood_requests
  where hospital_id = p_hospital_id
  order by created_at desc;
$$;

create or replace function public.create_patient_blood_request_demo(
  p_patient_id uuid,
  p_blood_group text,
  p_units integer,
  p_hospital_id uuid,
  p_urgency text,
  p_required_by_time text,
  p_notes text default null
)
returns public.blood_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user public.users%rowtype;
  v_hospital public.hospitals%rowtype;
  v_request public.blood_requests%rowtype;
  v_display text;
begin
  select * into v_user
  from public.users
  where id = p_patient_id;
  if not found then
    raise exception 'Complete patient registration before submitting a request';
  end if;

  select * into v_hospital
  from public.hospitals
  where id = p_hospital_id and verified = true;
  if not found then
    raise exception 'Selected hospital not found';
  end if;

  v_display := 'BC' || lpad((floor(1000 + random() * 9000))::int::text, 4, '0');

  insert into public.blood_requests (
    request_id_display,
    patient_id,
    patient_name,
    patient_phone,
    hospital_id,
    hospital_name,
    blood_group,
    component,
    units,
    urgency,
    status,
    location,
    latitude,
    longitude,
    distance_km,
    required_by_time,
    status_updated_at,
    notes
  )
  values (
    v_display,
    v_user.id,
    v_user.name,
    v_user.phone,
    v_hospital.id,
    v_hospital.name,
    p_blood_group,
    'Red Blood Cells',
    p_units,
    p_urgency,
    'hospital_notified',
    v_hospital.city,
    v_hospital.latitude,
    v_hospital.longitude,
    0,
    p_required_by_time,
    now(),
    p_notes
  )
  returning * into v_request;

  insert into public.notifications (
    target_role,
    target_user_id,
    title,
    message,
    request_id,
    urgency
  )
  values (
    'hospital',
    v_hospital.user_id,
    'New Emergency Blood Request',
    format('New %s blood request from %s, %s units.', v_request.blood_group, v_request.patient_name, v_request.units),
    v_request.id,
    'emergency'
  );

  return v_request;
end;
$$;

create or replace function public.update_blood_request_status_demo(
  p_request_id uuid,
  p_hospital_id uuid,
  p_status text,
  p_password text
)
returns public.blood_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.blood_requests%rowtype;
begin
  if p_password <> 'hospital123' then
    raise exception 'Invalid hospital demo password';
  end if;

  select * into v_request
  from public.blood_requests
  where id = p_request_id
    and hospital_id = p_hospital_id
  for update;
  if not found then
    raise exception 'Request not found for the selected hospital';
  end if;

  if p_status not in ('request_approved', 'on_the_way', 'completed', 'cancelled') then
    raise exception 'Invalid request status';
  end if;

  if v_request.status = 'completed' or v_request.status = 'cancelled' then
    raise exception 'This request is already closed';
  end if;

  update public.blood_requests
  set
    status = p_status,
    status_updated_at = now(),
    updated_at = now(),
    hospital_confirmed_at =
      case when p_status = 'request_approved'
        then coalesce(hospital_confirmed_at, now())
        else hospital_confirmed_at
      end
  where id = p_request_id
  returning * into v_request;

  insert into public.notifications (
    target_role,
    target_user_id,
    title,
    message,
    request_id,
    urgency
  )
  values (
    'patient',
    v_request.patient_id,
    'Blood Request Status Updated',
    case p_status
      when 'request_approved' then 'The hospital has approved your blood request.'
      when 'on_the_way' then 'The hospital has started arranging and sending the blood.'
      when 'completed' then 'Your blood request has been completed.'
      else 'The hospital rejected or cancelled your blood request.'
    end,
    v_request.id,
    'emergency'
  );

  return v_request;
end;
$$;

grant execute on function public.find_demo_patient(text) to anon, authenticated;
grant execute on function public.complete_demo_patient(text, text, text, integer, text, double precision, double precision) to anon, authenticated;
grant execute on function public.get_demo_patient_requests(uuid) to anon, authenticated;
grant execute on function public.get_demo_hospital_requests(uuid) to anon, authenticated;
grant execute on function public.create_patient_blood_request_demo(uuid, text, integer, uuid, text, text, text) to anon, authenticated;
grant execute on function public.update_blood_request_status_demo(uuid, uuid, text, text) to anon, authenticated;
