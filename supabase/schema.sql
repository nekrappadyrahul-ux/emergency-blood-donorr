-- BloodConnect Supabase Schema, Role-Based RLS, Server-Side Geo Offset, Rate Limiting & RPCs
-- Run this in Supabase SQL Editor (Project -> SQL Editor -> New Query)

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. CORE TABLES
-- ============================================================================

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  name text not null default '',
  phone text not null default '',
  role text not null default 'patient' check (role in ('patient', 'donor', 'hospital')),
  verified boolean not null default false,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.donor_profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  name text not null,
  phone text not null,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-')),
  sex text not null default 'male' check (sex in ('male', 'female')),
  age integer not null default 25 check (age between 18 and 65),
  available boolean not null default true,
  location text not null,
  latitude double precision not null,
  longitude double precision not null,
  approx_latitude double precision not null default 0,
  approx_longitude double precision not null default 0,
  last_donation_date date,
  total_donations integer not null default 0,
  consent_given boolean not null default true,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hospitals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  name text not null,
  address text not null,
  city text not null,
  phone text not null,
  latitude double precision not null,
  longitude double precision not null,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-')),
  component text not null check (component in ('Red Blood Cells', 'Whole Blood', 'Platelets', 'Plasma')),
  units integer not null default 0 check (units >= 0),
  updated_at timestamptz not null default now(),
  unique (hospital_id, blood_group, component)
);

create table if not exists public.blood_requests (
  id uuid primary key default gen_random_uuid(),
  request_id_display text not null unique,
  patient_id uuid not null references public.users(id) on delete cascade,
  patient_name text not null,
  patient_phone text not null,
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  hospital_name text not null,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-')),
  component text not null check (component in ('Red Blood Cells', 'Whole Blood', 'Platelets', 'Plasma')),
  units integer not null check (units between 1 and 20),
  urgency text not null check (urgency in ('ASAP', 'Within 2 hours', 'Today')),
  status text not null default 'created' check (status in ('created', 'donor_hospital_found', 'confirmation_pending', 'fulfilled', 'cancelled')),
  location text not null,
  latitude double precision,
  longitude double precision,
  distance_km double precision not null default 0,
  required_by_time text not null,
  matched_donor_id uuid references public.users(id),
  matched_donor_name text,
  donor_accepted_at timestamptz,
  hospital_confirmed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  target_role text not null check (target_role in ('patient', 'donor', 'hospital')),
  target_user_id uuid references public.users(id) on delete cascade,
  title text not null,
  message text not null,
  request_id uuid references public.blood_requests(id) on delete cascade,
  urgency text not null default 'normal' check (urgency in ('normal', 'emergency')),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_hospital on public.inventory (hospital_id, blood_group, component);
create index if not exists idx_requests_patient on public.blood_requests (patient_id, created_at desc);
create index if not exists idx_requests_hospital on public.blood_requests (hospital_id, status);
create index if not exists idx_requests_status on public.blood_requests (status, created_at desc);
create index if not exists idx_notifications_user on public.notifications (target_user_id, created_at desc);

-- ============================================================================
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

create or replace function public.haversine_km(
  lat1 double precision,
  lon1 double precision,
  lat2 double precision,
  lon2 double precision
)
returns double precision
language sql
immutable
as $$
  select
    6371.0 * 2.0 * asin(
      sqrt(
        power(sin(radians((lat2 - lat1) / 2.0)), 2) +
        cos(radians(lat1)) * cos(radians(lat2)) *
        power(sin(radians((lon2 - lon1) / 2.0)), 2)
      )
    );
$$;

-- Server-side 500m-1000m privacy offset for donor map coordinates
create or replace function public.compute_approx_donor_coords()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  seed_val double precision;
  angle_rad double precision;
  distance_m double precision;
  delta_lat double precision;
  delta_lon double precision;
begin
  -- Deterministic per-user pseudo-random offset between 500m and 950m
  seed_val := abs(hashtext(new.user_id::text)) % 10000;
  angle_rad := (seed_val / 10000.0) * 2.0 * pi();
  distance_m := 500.0 + ((abs(hashtext(new.user_id::text || '_r')) % 450));

  delta_lat := (distance_m * cos(angle_rad)) / 111320.0;
  delta_lon := (distance_m * sin(angle_rad)) / (111320.0 * greatest(cos(radians(new.latitude)), 0.2));

  new.approx_latitude := round((new.latitude + delta_lat)::numeric, 5)::double precision;
  new.approx_longitude := round((new.longitude + delta_lon)::numeric, 5)::double precision;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_donor_approx_coords on public.donor_profiles;
create trigger trg_donor_approx_coords
before insert or update of latitude, longitude on public.donor_profiles
for each row
execute function public.compute_approx_donor_coords();

-- Component-specific donor compatibility in SQL
create or replace function public.is_component_compatible(
  p_donor_group text,
  p_recipient_group text,
  p_component text
)
returns boolean
language plpgsql
immutable
as $$
declare
  donor_abo text;
  donor_rh text;
  rec_abo text;
  rec_rh text;
begin
  donor_rh := right(p_donor_group, 1);
  donor_abo := left(p_donor_group, length(p_donor_group) - 1);
  rec_rh := right(p_recipient_group, 1);
  rec_abo := left(p_recipient_group, length(p_recipient_group) - 1);

  if p_component = 'Red Blood Cells' then
    -- Standard ABO/Rh compatibility
    if donor_rh = '+' and rec_rh = '-' then
      return false;
    end if;
    return case rec_abo
      when 'O' then donor_abo = 'O'
      when 'A' then donor_abo in ('A', 'O')
      when 'B' then donor_abo in ('B', 'O')
      when 'AB' then true
      else false
    end;
  elsif p_component = 'Plasma' then
    -- Reverse ABO compatibility (AB is universal plasma donor, O is universal plasma recipient)
    return case rec_abo
      when 'O' then true
      when 'A' then donor_abo in ('A', 'AB')
      when 'B' then donor_abo in ('B', 'AB')
      when 'AB' then donor_abo = 'AB'
      else false
    end;
  elsif p_component = 'Whole Blood' then
    -- Same ABO, compatible Rh
    if donor_abo <> rec_abo then
      return false;
    end if;
    if donor_rh = '+' and rec_rh = '-' then
      return false;
    end if;
    return true;
  elsif p_component = 'Platelets' then
    -- Hospital confirms final platelet compatibility; pre-screen ABO/Rh or same group
    if donor_rh = '+' and rec_rh = '-' then
      return false;
    end if;
    return case rec_abo
      when 'O' then donor_abo = 'O'
      when 'A' then donor_abo in ('A', 'O')
      when 'B' then donor_abo in ('B', 'O')
      when 'AB' then true
      else false
    end;
  end if;

  return false;
end;
$$;

-- Sex-specific donation interval (90 days men, 120 days women)
create or replace function public.is_donor_eligible_interval(
  p_last_donation date,
  p_sex text
)
returns boolean
language sql
stable
as $$
  select
    case
      when p_last_donation is null then true
      when p_sex = 'female' then (current_date - p_last_donation) >= 120
      else (current_date - p_last_donation) >= 90
    end;
$$;

-- Sync new auth.users signups into public.users
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, name, phone, role, verified)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, 'User'), '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'patient'),
    true
  )
  on conflict (id) do update
  set
    email = excluded.email,
    verified = true,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_auth_user();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.users enable row level security;
alter table public.donor_profiles enable row level security;
alter table public.hospitals enable row level security;
alter table public.inventory enable row level security;
alter table public.blood_requests enable row level security;
alter table public.notifications enable row level security;

-- USERS: users can read and update only their own record
drop policy if exists "users_select_own" on public.users;
create policy "users_select_own" on public.users
  for select using (auth.uid() = id);

drop policy if exists "users_insert_own" on public.users;
create policy "users_insert_own" on public.users
  for insert with check (auth.uid() = id);

drop policy if exists "users_update_own" on public.users;
create policy "users_update_own" on public.users
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

-- DONOR PROFILES: strict privacy! Only the donor themselves can SELECT/INSERT/UPDATE their raw row
-- Other users MUST use get_public_donor_pins() which omits phone & exact lat/lon!
drop policy if exists "donor_select_own" on public.donor_profiles;
create policy "donor_select_own" on public.donor_profiles
  for select using (auth.uid() = user_id);

drop policy if exists "donor_insert_own" on public.donor_profiles;
create policy "donor_insert_own" on public.donor_profiles
  for insert with check (auth.uid() = user_id);

drop policy if exists "donor_update_own" on public.donor_profiles;
create policy "donor_update_own" on public.donor_profiles
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- HOSPITALS: public read (verified hospitals or own hospital), staff can register/update own (cannot self-verify!)
drop policy if exists "hospitals_public_read" on public.hospitals;
create policy "hospitals_public_read" on public.hospitals
  for select using (verified = true or auth.uid() = user_id);

drop policy if exists "hospitals_insert_own" on public.hospitals;
create policy "hospitals_insert_own" on public.hospitals
  for insert with check (auth.uid() = user_id and verified = false);

drop policy if exists "hospitals_update_own_unverified_flag_locked" on public.hospitals;
create policy "hospitals_update_own_unverified_flag_locked" on public.hospitals
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and verified = (select h.verified from public.hospitals h where h.id = hospitals.id)
  );

-- INVENTORY: anyone can read inventory of verified hospitals; ONLY verified hospital owner can modify!
drop policy if exists "inventory_public_read" on public.inventory;
create policy "inventory_public_read" on public.inventory
  for select using (
    exists (
      select 1 from public.hospitals h
      where h.id = inventory.hospital_id
        and (h.verified = true or h.user_id = auth.uid())
    )
  );

drop policy if exists "inventory_verified_hospital_write" on public.inventory;
create policy "inventory_verified_hospital_write" on public.inventory
  for all using (
    exists (
      select 1 from public.hospitals h
      where h.id = inventory.hospital_id
        and h.user_id = auth.uid()
        and h.verified = true
    )
  )
  with check (
    exists (
      select 1 from public.hospitals h
      where h.id = inventory.hospital_id
        and h.user_id = auth.uid()
        and h.verified = true
    )
  );

-- BLOOD REQUESTS:
-- Patients read their own requests.
-- Hospital staff read requests targeting their hospital.
-- Eligible/verified donors read open requests ('created') or requests they accepted.
drop policy if exists "requests_role_select" on public.blood_requests;
create policy "requests_role_select" on public.blood_requests
  for select using (
    auth.uid() = patient_id
    or auth.uid() = matched_donor_id
    or exists (
      select 1 from public.hospitals h
      where h.id = blood_requests.hospital_id
        and h.user_id = auth.uid()
        and h.verified = true
    )
    or (
      status = 'created'
      and exists (
        select 1 from public.donor_profiles d
        where d.user_id = auth.uid()
      )
    )
  );

-- Patients can cancel their own requests; state transitions happen via audited RPCs
drop policy if exists "requests_patient_insert" on public.blood_requests;
create policy "requests_patient_insert" on public.blood_requests
  for insert with check (auth.uid() = patient_id);

-- NOTIFICATIONS: user reads notifications addressed to them or role-wide broadcasts matching their role
drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select" on public.notifications
  for select using (
    target_user_id = auth.uid()
    or (
      target_user_id is null
      and exists (
        select 1 from public.users u
        where u.id = auth.uid()
      )
    )
  );

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update using (target_user_id = auth.uid() or target_user_id is null)
  with check (target_user_id = auth.uid() or target_user_id is null);

-- ============================================================================
-- 4. SECURE RPCs (Privacy-Preserving Donor Pins, Phone Reveal, Rate Limit, Transitions)
-- ============================================================================

-- Return approximate donor pins (first name, blood group, approx area, offset coords, eligibility)
-- NEVER returns phone or exact latitude/longitude
create or replace function public.get_public_donor_pins(
  p_lat double precision default 12.6975,
  p_lon double precision default 75.0597,
  p_radius_km double precision default 25.0
)
returns table (
  user_id uuid,
  first_name text,
  blood_group text,
  sex text,
  approx_area text,
  approx_latitude double precision,
  approx_longitude double precision,
  last_donation_date date,
  total_donations integer,
  available boolean,
  verified boolean,
  eligible boolean,
  distance_km double precision
)
language sql
security definer
set search_path = public
as $$
  select
    d.user_id,
    split_part(d.name, ' ', 1) as first_name,
    d.blood_group,
    d.sex,
    d.location as approx_area,
    d.approx_latitude,
    d.approx_longitude,
    d.last_donation_date,
    d.total_donations,
    d.available,
    d.verified,
    public.is_donor_eligible_interval(d.last_donation_date, d.sex) as eligible,
    round(public.haversine_km(p_lat, p_lon, d.latitude, d.longitude)::numeric, 1)::double precision as distance_km
  from public.donor_profiles d
  where d.available = true
    and public.is_donor_eligible_interval(d.last_donation_date, d.sex) = true
    and public.haversine_km(p_lat, p_lon, d.latitude, d.longitude) <= p_radius_km
  order by distance_km asc;
$$;

-- Reveal donor phone ONLY to the requester or target hospital AFTER acceptance
create or replace function public.get_accepted_donor_contact(p_request_id uuid)
returns table (
  donor_name text,
  donor_phone text,
  blood_group text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.blood_requests%rowtype;
  v_is_authorized boolean;
begin
  select * into v_req from public.blood_requests where id = p_request_id;
  if not found or v_req.matched_donor_id is null then
    return;
  end if;

  if v_req.status not in ('donor_hospital_found', 'confirmation_pending', 'fulfilled') then
    return;
  end if;

  v_is_authorized := (
    auth.uid() = v_req.patient_id
    or auth.uid() = v_req.matched_donor_id
    or exists (
      select 1 from public.hospitals h
      where h.id = v_req.hospital_id and h.user_id = auth.uid() and h.verified = true
    )
  );

  if not v_is_authorized then
    raise exception 'Not authorized to view donor contact';
  end if;

  return query
  select d.name, d.phone, d.blood_group
  from public.donor_profiles d
  where d.user_id = v_req.matched_donor_id;
end;
$$;

-- Rate-limited emergency request creation + server-side donor matching & notifications
create or replace function public.create_emergency_request(
  p_blood_group text,
  p_component text,
  p_units integer,
  p_hospital_id uuid,
  p_urgency text,
  p_patient_name text,
  p_patient_phone text,
  p_required_by_time text,
  p_location text,
  p_latitude double precision default null,
  p_longitude double precision default null,
  p_notes text default null
)
returns public.blood_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_recent_count integer;
  v_hospital public.hospitals%rowtype;
  v_display_id text;
  v_req public.blood_requests%rowtype;
  v_lat double precision;
  v_lon double precision;
  v_dist double precision;
  v_donor record;
begin
  if v_uid is null then
    raise exception 'Authentication required to create an emergency request';
  end if;

  -- Rate limiting: max 5 requests in 15 minutes per user
  select count(*) into v_recent_count
  from public.blood_requests
  where patient_id = v_uid
    and created_at > now() - interval '15 minutes';

  if v_recent_count >= 5 then
    raise exception 'Rate limit exceeded: please wait before submitting another request';
  end if;

  select * into v_hospital from public.hospitals where id = p_hospital_id and verified = true;
  if not found then
    raise exception 'Selected hospital is not verified or does not exist';
  end if;

  v_lat := coalesce(p_latitude, v_hospital.latitude);
  v_lon := coalesce(p_longitude, v_hospital.longitude);
  v_dist := round(public.haversine_km(v_lat, v_lon, v_hospital.latitude, v_hospital.longitude)::numeric, 1)::double precision;
  v_display_id := 'BC' || lpad((floor(1000 + random() * 9000))::int::text, 4, '0');

  insert into public.blood_requests (
    request_id_display, patient_id, patient_name, patient_phone,
    hospital_id, hospital_name, blood_group, component, units,
    urgency, status, location, latitude, longitude, distance_km,
    required_by_time, notes
  )
  values (
    v_display_id, v_uid, trim(p_patient_name), trim(p_patient_phone),
    v_hospital.id, v_hospital.name, p_blood_group, p_component, p_units,
    p_urgency, 'created', coalesce(nullif(trim(p_location), ''), v_hospital.city),
    v_lat, v_lon, v_dist, p_required_by_time, p_notes
  )
  returning * into v_req;

  -- Notify Hospital
  insert into public.notifications (target_role, target_user_id, title, message, request_id, urgency)
  values (
    'hospital',
    v_hospital.user_id,
    'New Emergency Blood Request',
    format('New %s (%s) request — %s units required at %s by %s.', p_blood_group, p_component, p_units, v_hospital.name, trim(p_patient_name)),
    v_req.id,
    'emergency'
  );

  -- Match eligible available donors within 10 km using component-specific compatibility & 90/120 day gap
  for v_donor in
    select
      d.user_id,
      round(public.haversine_km(v_hospital.latitude, v_hospital.longitude, d.latitude, d.longitude)::numeric, 1) as km
    from public.donor_profiles d
    where d.available = true
      and d.user_id <> v_uid
      and public.is_donor_eligible_interval(d.last_donation_date, d.sex) = true
      and public.is_component_compatible(d.blood_group, p_blood_group, p_component) = true
      and public.haversine_km(v_hospital.latitude, v_hospital.longitude, d.latitude, d.longitude) <= 10.0
  loop
    insert into public.notifications (target_role, target_user_id, title, message, request_id, urgency)
    values (
      'donor',
      v_donor.user_id,
      'Emergency Blood Request Nearby',
      format('A %s (%s) request is %s km from you at %s.', p_blood_group, p_component, v_donor.km, v_hospital.name),
      v_req.id,
      'emergency'
    );
  end loop;

  return v_req;
end;
$$;

-- Donor accepts a compatible request
create or replace function public.accept_blood_request(p_request_id uuid)
returns public.blood_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_donor public.donor_profiles%rowtype;
  v_req public.blood_requests%rowtype;
  v_hospital_uid uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_donor from public.donor_profiles where user_id = v_uid;
  if not found then
    raise exception 'Complete your donor profile before accepting requests';
  end if;

  if not public.is_donor_eligible_interval(v_donor.last_donation_date, v_donor.sex) then
    raise exception 'You are within the mandatory recovery gap (90 days men / 120 days women)';
  end if;

  select * into v_req from public.blood_requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;

  if v_req.status <> 'created' then
    raise exception 'This request has already been matched or closed';
  end if;

  if not public.is_component_compatible(v_donor.blood_group, v_req.blood_group, v_req.component) then
    raise exception 'Your blood group is not compatible for this component';
  end if;

  update public.blood_requests
  set
    status = 'donor_hospital_found',
    matched_donor_id = v_uid,
    matched_donor_name = split_part(v_donor.name, ' ', 1) || ' (Verified Donor)',
    donor_accepted_at = now(),
    updated_at = now()
  where id = p_request_id
  returning * into v_req;

  select user_id into v_hospital_uid from public.hospitals where id = v_req.hospital_id;

  insert into public.notifications (target_role, target_user_id, title, message, request_id, urgency)
  values (
    'patient',
    v_req.patient_id,
    'Donor Found & Accepted',
    format('Your %s (%s) request #%s was accepted by donor %s. Contact number is now unlocked in Tracker.', v_req.blood_group, v_req.component, v_req.request_id_display, split_part(v_donor.name, ' ', 1)),
    v_req.id,
    'normal'
  );

  insert into public.notifications (target_role, target_user_id, title, message, request_id, urgency)
  values (
    'hospital',
    v_hospital_uid,
    'Donor Confirmed for Request',
    format('Donor %s (%s) accepted request #%s.', split_part(v_donor.name, ' ', 1), v_donor.blood_group, v_req.request_id_display),
    v_req.id,
    'normal'
  );

  return v_req;
end;
$$;

-- Verified hospital confirms blood reserve / platelet match -> confirmation_pending
create or replace function public.confirm_blood_request(p_request_id uuid)
returns public.blood_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.blood_requests%rowtype;
  v_hospital public.hospitals%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_req from public.blood_requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;

  select * into v_hospital
  from public.hospitals
  where id = v_req.hospital_id and user_id = v_uid and verified = true;

  if not found then
    raise exception 'Only the assigned, manually verified hospital can confirm this request';
  end if;

  if v_req.status in ('fulfilled', 'cancelled') then
    raise exception 'Cannot confirm a closed request';
  end if;

  update public.blood_requests
  set
    status = 'confirmation_pending',
    hospital_confirmed_at = now(),
    updated_at = now()
  where id = p_request_id
  returning * into v_req;

  update public.inventory
  set
    units = greatest(0, units - v_req.units),
    updated_at = now()
  where hospital_id = v_req.hospital_id
    and blood_group = v_req.blood_group
    and component = v_req.component;

  insert into public.notifications (target_role, target_user_id, title, message, request_id, urgency)
  values (
    'patient',
    v_req.patient_id,
    'Request Confirmed by Hospital',
    format('Your %s (%s) request #%s is confirmed by %s.', v_req.blood_group, v_req.component, v_req.request_id_display, v_hospital.name),
    v_req.id,
    'normal'
  );

  return v_req;
end;
$$;

-- Verified hospital marks request as fulfilled
create or replace function public.fulfill_blood_request(p_request_id uuid)
returns public.blood_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.blood_requests%rowtype;
  v_hospital public.hospitals%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_req from public.blood_requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;

  select * into v_hospital
  from public.hospitals
  where id = v_req.hospital_id and user_id = v_uid and verified = true;

  if not found then
    raise exception 'Only the assigned, manually verified hospital can fulfill this request';
  end if;

  if v_req.status = 'cancelled' then
    raise exception 'Cannot fulfill a cancelled request';
  end if;

  update public.blood_requests
  set
    status = 'fulfilled',
    updated_at = now()
  where id = p_request_id
  returning * into v_req;

  if v_req.matched_donor_id is not null then
    update public.donor_profiles
    set
      total_donations = total_donations + 1,
      last_donation_date = current_date,
      updated_at = now()
    where user_id = v_req.matched_donor_id;
  end if;

  insert into public.notifications (target_role, target_user_id, title, message, request_id, urgency)
  values (
    'patient',
    v_req.patient_id,
    'Blood Request Fulfilled',
    format('Blood request #%s has been fulfilled by %s.', v_req.request_id_display, v_hospital.name),
    v_req.id,
    'normal'
  );

  return v_req;
end;
$$;

-- Patient cancels own open request
create or replace function public.cancel_blood_request(p_request_id uuid)
returns public.blood_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_req public.blood_requests%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_req from public.blood_requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;

  if v_req.patient_id <> v_uid then
    raise exception 'Only the requester can cancel this request';
  end if;

  if v_req.status in ('fulfilled', 'cancelled') then
    raise exception 'Request is already closed';
  end if;

  update public.blood_requests
  set
    status = 'cancelled',
    updated_at = now()
  where id = p_request_id
  returning * into v_req;

  if v_req.matched_donor_id is not null then
    insert into public.notifications (target_role, target_user_id, title, message, request_id, urgency)
    values (
      'donor',
      v_req.matched_donor_id,
      'Request Cancelled',
      format('Request #%s has been cancelled by the patient.', v_req.request_id_display),
      v_req.id,
      'normal'
    );
  end if;

  return v_req;
end;
$$;

-- Grant RPC execution to authenticated and anon (where appropriate)
grant execute on function public.get_public_donor_pins(double precision, double precision, double precision) to anon, authenticated;
grant execute on function public.get_accepted_donor_contact(uuid) to authenticated;
grant execute on function public.create_emergency_request(text, text, integer, uuid, text, text, text, text, text, double precision, double precision, text) to authenticated;
grant execute on function public.accept_blood_request(uuid) to authenticated;
grant execute on function public.confirm_blood_request(uuid) to authenticated;
grant execute on function public.fulfill_blood_request(uuid) to authenticated;
grant execute on function public.cancel_blood_request(uuid) to authenticated;

-- ============================================================================
-- 5. ENABLE SUPABASE REALTIME
-- ============================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'inventory'
  ) then
    alter publication supabase_realtime add table public.inventory;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'blood_requests'
  ) then
    alter publication supabase_realtime add table public.blood_requests;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'hospitals'
  ) then
    alter publication supabase_realtime add table public.hospitals;
  end if;
end $$;
