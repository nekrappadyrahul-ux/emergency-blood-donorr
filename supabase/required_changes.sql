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

create or replace function public.cancel_demo_request(
  p_request_id uuid,
  p_patient_id uuid
)
returns public.blood_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.blood_requests%rowtype;
begin
  select * into v_request
  from public.blood_requests
  where id = p_request_id
    and patient_id = p_patient_id
  for update;
  if not found then raise exception 'Request not found for this patient'; end if;
  if v_request.status in ('completed', 'cancelled') then raise exception 'This request is already closed'; end if;

  update public.blood_requests
  set status = 'cancelled',
      status_updated_at = now(),
      updated_at = now()
  where id = p_request_id
  returning * into v_request;
  return v_request;
end;
$$;

create or replace function public.update_hospital_stock_demo(
  p_hospital_id uuid,
  p_blood_group text,
  p_units integer,
  p_component text,
  p_password text
)
returns public.inventory
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inventory public.inventory%rowtype;
begin
  if p_password <> 'hospital123' then raise exception 'Invalid hospital demo password'; end if;
  if p_units < 0 then raise exception 'Inventory units cannot be negative'; end if;

  update public.inventory
  set units = p_units,
      updated_at = now()
  where hospital_id = p_hospital_id
    and blood_group = p_blood_group
    and component = p_component
  returning * into v_inventory;

  if not found then
    insert into public.inventory (
      hospital_id,
      blood_group,
      component,
      units,
      updated_at
    )
    values (
      p_hospital_id,
      p_blood_group,
      p_component,
      p_units,
      now()
    )
    returning * into v_inventory;
  end if;

  return v_inventory;
end;
$$;

create or replace function public.get_demo_donors()
returns setof public.donor_profiles
language sql
security definer
set search_path = public
stable
as $$
  select *
  from public.donor_profiles
  where verified = true;
$$;

create or replace function public.register_demo_donor(
  p_user_id uuid,
  p_name text,
  p_phone text,
  p_blood_group text,
  p_age integer,
  p_available boolean,
  p_location text,
  p_latitude double precision,
  p_longitude double precision,
  p_last_donation_date date
)
returns public.donor_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_donor public.donor_profiles%rowtype;
begin
  insert into public.donor_profiles (
    user_id, name, phone, blood_group, sex, age, available,
    location, latitude, longitude, last_donation_date,
    total_donations, consent_given, verified
  )
  values (
    p_user_id, trim(p_name), p_phone, p_blood_group, 'male', p_age, p_available,
    p_location, p_latitude, p_longitude, p_last_donation_date,
    0, true, true
  )
  on conflict (user_id) do update
  set
    name = excluded.name,
    phone = excluded.phone,
    blood_group = excluded.blood_group,
    age = excluded.age,
    available = excluded.available,
    location = excluded.location,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    last_donation_date = coalesce(excluded.last_donation_date, public.donor_profiles.last_donation_date),
    updated_at = now()
  returning * into v_donor;
  return v_donor;
end;
$$;

create or replace function public.set_demo_donor_availability(
  p_user_id uuid,
  p_available boolean
)
returns public.donor_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_donor public.donor_profiles%rowtype;
begin
  update public.donor_profiles
  set available = p_available,
      updated_at = now()
  where user_id = p_user_id
  returning * into v_donor;
  if not found then raise exception 'Donor profile not found'; end if;
  return v_donor;
end;
$$;

create or replace function public.accept_demo_request(
  p_request_id uuid,
  p_donor_id uuid,
  p_hospital_id uuid
)
returns public.blood_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.blood_requests%rowtype;
  v_donor public.donor_profiles%rowtype;
begin
  select * into v_request
  from public.blood_requests
  where id = p_request_id
  for update;
  if not found then raise exception 'Request not found'; end if;
  if v_request.status in ('completed', 'cancelled') then raise exception 'Request is already closed'; end if;
  if v_request.matched_donor_id is not null then raise exception 'This request already has a matched donor'; end if;

  select * into v_donor
  from public.donor_profiles
  where user_id = p_donor_id
    and verified = true;
  if not found then raise exception 'Donor profile not found'; end if;

  update public.blood_requests
  set status = 'request_approved',
      matched_donor_id = p_donor_id,
      matched_donor_name = v_donor.name,
      donor_accepted_at = now(),
      status_updated_at = now(),
      updated_at = now()
  where id = p_request_id
  returning * into v_request;

  insert into public.notifications (
    target_role, target_user_id, title, message, request_id, urgency
  )
  values (
    'patient', v_request.patient_id, 'Request Approved',
    format('A donor accepted blood request %s.', v_request.request_id_display),
    v_request.id, 'normal'
  );
  return v_request;
end;
$$;

create or replace function public.update_demo_location(
  p_user_id uuid,
  p_city text,
  p_latitude double precision,
  p_longitude double precision
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.users
  set city = p_city,
      latitude = p_latitude,
      longitude = p_longitude,
      updated_at = now()
  where id = p_user_id;

  update public.donor_profiles
  set location = p_city,
      latitude = p_latitude,
      longitude = p_longitude,
      updated_at = now()
  where user_id = p_user_id;
end;
$$;

grant execute on function public.cancel_demo_request(uuid, uuid) to anon, authenticated;
grant execute on function public.update_hospital_stock_demo(uuid, text, integer, text, text) to anon, authenticated;
grant execute on function public.get_demo_donors() to anon, authenticated;
grant execute on function public.register_demo_donor(uuid, text, text, text, integer, boolean, text, double precision, double precision, date) to anon, authenticated;
grant execute on function public.set_demo_donor_availability(uuid, boolean) to anon, authenticated;
grant execute on function public.accept_demo_request(uuid, uuid, uuid) to anon, authenticated;
grant execute on function public.update_demo_location(uuid, text, double precision, double precision) to anon, authenticated;

create or replace function public.mark_demo_notifications_read(
  p_user_id uuid
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.notifications
  set read = true
  where target_user_id = p_user_id
     or target_user_id is null;
$$;

create or replace function public.mark_demo_notification_read(p_notification_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.notifications
  set read = true
  where id = p_notification_id;
$$;

grant execute on function public.mark_demo_notifications_read(uuid) to anon, authenticated;
grant execute on function public.mark_demo_notification_read(uuid) to anon, authenticated;

create table if not exists public.donation_records (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid references public.users(id) on delete set null,
  donor_name text not null,
  donor_phone text,
  blood_group text not null,
  units integer not null default 1,
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  linked_request_id uuid references public.blood_requests(id) on delete set null,
  registered_by_role text not null default 'patient',
  on_behalf_of_patient_name text,
  note text,
  donated_at timestamptz not null default now()
);

create or replace function public.register_demo_donation(
  p_donor_name text,
  p_donor_phone text,
  p_blood_group text,
  p_units integer,
  p_hospital_id uuid,
  p_linked_request_id uuid,
  p_on_behalf_of_patient_name text,
  p_note text
)
returns public.donation_records
language plpgsql
security definer
set search_path = public
as $$
declare
  v_record public.donation_records%rowtype;
begin
  insert into public.donation_records (
    donor_name, donor_phone, blood_group, units, hospital_id,
    linked_request_id, registered_by_role, on_behalf_of_patient_name, note
  )
  values (
    trim(p_donor_name), p_donor_phone, p_blood_group, p_units, p_hospital_id,
    p_linked_request_id, 'patient', p_on_behalf_of_patient_name, p_note
  )
  returning * into v_record;
  return v_record;
end;
$$;

create or replace function public.get_demo_donations()
returns setof public.donation_records
language sql
security definer
set search_path = public
stable
as $$
  select *
  from public.donation_records
  order by donated_at desc;
$$;

grant execute on function public.register_demo_donation(text, text, text, integer, uuid, uuid, text, text) to anon, authenticated;
grant execute on function public.get_demo_donations() to anon, authenticated;

create or replace function public.get_demo_notifications(
  p_user_id uuid,
  p_hospital_id uuid
)
returns setof public.notifications
language sql
security definer
set search_path = public
stable
as $$
  select *
  from public.notifications
  where target_user_id = p_user_id
     or target_role = 'all'
     or (target_role = 'hospital' and p_hospital_id is not null)
  order by created_at desc
  limit 100;
$$;

grant execute on function public.get_demo_notifications(uuid, uuid) to anon, authenticated;
