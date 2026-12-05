-- Physiowell Production Schema for Supabase (PostgreSQL)
-- Run this entire script once in the Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. Clinics (multi-tenant root)
create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null default 'Hyderabad',
  phone text,
  plan_tier text not null default 'free' check (plan_tier in ('free', 'premium')),
  active_patient_limit integer not null default 10,
  custom_lists jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Practitioner Profiles (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'clinician', 'assistant')),
  full_name text not null,
  email text not null,
  registration_no text not null,
  licence_file_path text,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Patients
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  name text not null,
  age text,
  sex text not null default 'Female' check (sex in ('Female', 'Male', 'Other')),
  phone text,
  complaint text not null,
  onset text,
  rom_label text not null default 'Range of motion',
  rom_target numeric not null default 90,
  short_term_goals text not null default '',
  long_term_goals text not null default '',
  assessment jsonb not null default '{}'::jsonb,
  medical_history text,
  consent_recorded_at timestamptz,
  status text not null default 'active' check (status in ('active', 'resolved', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Clinical Sessions (SOAP notes + outcome metrics)
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  clinician_id uuid references auth.users(id) on delete set null,
  n integer not null,
  date date not null default current_date,
  pain integer not null check (pain between 0 and 10),
  rom numeric not null default 0,
  mmt integer not null check (mmt between 0 and 5),
  goal integer not null default 0 check (goal between 0 and 100),
  tests jsonb not null default '[]'::jsonb,
  interventions jsonb not null default '[]'::jsonb,
  modalities jsonb not null default '[]'::jsonb,
  s text not null default '',
  o text not null default '',
  a text not null default '',
  p text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Appointments & Next-Visit Checklists
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  clinician_id uuid references auth.users(id) on delete set null,
  date date not null,
  time text not null default '17:00',
  checklist jsonb not null default '[]'::jsonb,
  confirmed boolean not null default false,
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Home Exercise Plans (1 active plan per patient)
create table if not exists public.home_plans (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  patient_id uuid not null unique references public.patients(id) on delete cascade,
  exercises jsonb not null default '[]'::jsonb,
  precautions text not null default '',
  sent_on date,
  updated_at timestamptz not null default now()
);

-- 7. Audit Logs (tracks clinical record creation, edits, and deletions)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes for fast clinic-scoped queries
create index if not exists idx_profiles_clinic on public.profiles(clinic_id);
create index if not exists idx_patients_clinic_status on public.patients(clinic_id, status);
create index if not exists idx_sessions_patient_n on public.sessions(patient_id, n);
create index if not exists idx_appointments_clinic_date on public.appointments(clinic_id, status, date);
create index if not exists idx_audit_logs_clinic on public.audit_logs(clinic_id, created_at desc);

-- Helper: get current user's clinic_id safely inside RLS
create or replace function public.current_clinic_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select clinic_id from public.profiles where id = auth.uid() limit 1;
$$;

-- Trigger helper: auto-update updated_at
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_clinics_updated on public.clinics;
create trigger trg_clinics_updated before update on public.clinics
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_patients_updated on public.patients;
create trigger trg_patients_updated before update on public.patients
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_sessions_updated on public.sessions;
create trigger trg_sessions_updated before update on public.sessions
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_appointments_updated on public.appointments;
create trigger trg_appointments_updated before update on public.appointments
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_home_plans_updated on public.home_plans;
create trigger trg_home_plans_updated before update on public.home_plans
  for each row execute function public.touch_updated_at();

-- Security Trigger: prevent authenticated clients from self-upgrading plan_tier or verification_status
create or replace function public.protect_clinic_billing_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    new.plan_tier = old.plan_tier;
    new.active_patient_limit = old.active_patient_limit;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_clinic_billing on public.clinics;
create trigger trg_protect_clinic_billing before update on public.clinics
  for each row execute function public.protect_clinic_billing_fields();

create or replace function public.protect_profile_admin_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    new.verification_status = old.verification_status;
    new.role = old.role;
    new.clinic_id = old.clinic_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_admin on public.profiles;
create trigger trg_protect_profile_admin before update on public.profiles
  for each row execute function public.protect_profile_admin_fields();

-- Business Rule Trigger: enforce Free plan active patient limit (10)
create or replace function public.enforce_free_patient_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
  v_limit integer;
  v_count integer;
begin
  if new.status <> 'active' then
    return new;
  end if;

  select plan_tier, active_patient_limit
    into v_plan, v_limit
    from public.clinics
   where id = new.clinic_id;

  if v_plan = 'free' then
    select count(*)
      into v_count
      from public.patients
     where clinic_id = new.clinic_id
       and status = 'active'
       and id <> new.id;

    if v_count >= coalesce(v_limit, 10) then
      raise exception 'Free plan is limited to % active patients. Resolve an existing patient or upgrade to Premium.', coalesce(v_limit, 10);
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_free_patient_limit on public.patients;
create trigger trg_enforce_free_patient_limit
  before insert or update of status on public.patients
  for each row execute function public.enforce_free_patient_limit();

-- Auth Trigger: automatically create clinic + profile when a practitioner signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinic_id uuid;
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.clinics (name, city)
  values (
    coalesce(nullif(trim(v_meta->>'clinic_name'), ''), 'My Physiotherapy Clinic'),
    coalesce(nullif(trim(v_meta->>'city'), ''), 'Hyderabad')
  )
  returning id into v_clinic_id;

  insert into public.profiles (id, clinic_id, role, full_name, email, registration_no, licence_file_path)
  values (
    new.id,
    v_clinic_id,
    'owner',
    coalesce(nullif(trim(v_meta->>'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    coalesce(nullif(trim(v_meta->>'registration_no'), ''), 'PENDING'),
    nullif(trim(v_meta->>'licence_file_path'), '')
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Enable Row-Level Security (RLS) on all tables
alter table public.clinics enable row level security;
alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.sessions enable row level security;
alter table public.appointments enable row level security;
alter table public.home_plans enable row level security;
alter table public.audit_logs enable row level security;

-- Clinics policies
drop policy if exists "clinics_select_own" on public.clinics;
create policy "clinics_select_own" on public.clinics
  for select to authenticated
  using (id = public.current_clinic_id());

drop policy if exists "clinics_update_own" on public.clinics;
create policy "clinics_update_own" on public.clinics
  for update to authenticated
  using (id = public.current_clinic_id())
  with check (id = public.current_clinic_id());

-- Profiles policies
drop policy if exists "profiles_select_clinic" on public.profiles;
create policy "profiles_select_clinic" on public.profiles
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Patients policies
drop policy if exists "patients_clinic_all" on public.patients;
create policy "patients_clinic_all" on public.patients
  for all to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

-- Sessions policies
drop policy if exists "sessions_clinic_all" on public.sessions;
create policy "sessions_clinic_all" on public.sessions
  for all to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

-- Appointments policies
drop policy if exists "appointments_clinic_all" on public.appointments;
create policy "appointments_clinic_all" on public.appointments
  for all to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

-- Home plans policies
drop policy if exists "home_plans_clinic_all" on public.home_plans;
create policy "home_plans_clinic_all" on public.home_plans
  for all to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

-- Audit logs policies (insert + read within clinic; immutable)
drop policy if exists "audit_logs_clinic_select" on public.audit_logs;
create policy "audit_logs_clinic_select" on public.audit_logs
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists "audit_logs_clinic_insert" on public.audit_logs;
create policy "audit_logs_clinic_insert" on public.audit_logs
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());

-- Private Storage Bucket for practitioner licences / IDs
insert into storage.buckets (id, name, public)
values ('licences', 'licences', false)
on conflict (id) do nothing;

drop policy if exists "licences_upload_own" on storage.objects;
create policy "licences_upload_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'licences'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "licences_read_own" on storage.objects;
create policy "licences_read_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'licences'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Private Storage Bucket for generated patient home-plan PDFs (shared via 30-day signed URLs)
insert into storage.buckets (id, name, public)
values ('home-plans', 'home-plans', false)
on conflict (id) do nothing;

drop policy if exists "home_plans_upload_clinic" on storage.objects;
create policy "home_plans_upload_clinic" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'home-plans'
    and (storage.foldername(name))[1] = public.current_clinic_id()::text
  );

drop policy if exists "home_plans_update_clinic" on storage.objects;
create policy "home_plans_update_clinic" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'home-plans'
    and (storage.foldername(name))[1] = public.current_clinic_id()::text
  );

drop policy if exists "home_plans_read_clinic" on storage.objects;
create policy "home_plans_read_clinic" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'home-plans'
    and (storage.foldername(name))[1] = public.current_clinic_id()::text
  );

-- 8. Payment Requests & Automatic Premium Verification
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  amount_pkr integer not null default 2000,
  method text not null,
  transaction_ref text not null,
  receipt_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payment_requests_clinic on public.payment_requests(clinic_id, created_at desc);

drop trigger if exists trg_payment_requests_updated on public.payment_requests;
create trigger trg_payment_requests_updated before update on public.payment_requests
  for each row execute function public.touch_updated_at();

-- Auto-upgrade clinic to Premium when an admin marks a payment_request as 'approved'
create or replace function public.handle_payment_approval()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approved' and (old.status is distinct from 'approved') then
    update public.clinics
       set plan_tier = 'premium'
     where id = new.clinic_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_payment_approved on public.payment_requests;
create trigger trg_payment_approved
  after update of status on public.payment_requests
  for each row execute function public.handle_payment_approval();

alter table public.payment_requests enable row level security;

drop policy if exists "payment_requests_select_clinic" on public.payment_requests;
create policy "payment_requests_select_clinic" on public.payment_requests
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists "payment_requests_insert_clinic" on public.payment_requests;
create policy "payment_requests_insert_clinic" on public.payment_requests
  for insert to authenticated
  with check (
    clinic_id = public.current_clinic_id()
    and status = 'pending'
  );

-- Private Storage Bucket for payment receipt screenshots
insert into storage.buckets (id, name, public)
values ('payments', 'payments', false)
on conflict (id) do nothing;

drop policy if exists "payments_upload_clinic" on storage.objects;
create policy "payments_upload_clinic" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payments'
    and (storage.foldername(name))[1] = public.current_clinic_id()::text
  );

drop policy if exists "payments_read_clinic" on storage.objects;
create policy "payments_read_clinic" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payments'
    and (storage.foldername(name))[1] = public.current_clinic_id()::text
  );

-- Private Storage Bucket for patient radiographic imaging / reports
insert into storage.buckets (id, name, public)
values ('imaging', 'imaging', false)
on conflict (id) do nothing;

drop policy if exists "imaging_upload_clinic" on storage.objects;
create policy "imaging_upload_clinic" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'imaging'
    and (storage.foldername(name))[1] = public.current_clinic_id()::text
  );

drop policy if exists "imaging_read_clinic" on storage.objects;
create policy "imaging_read_clinic" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'imaging'
    and (storage.foldername(name))[1] = public.current_clinic_id()::text
  );
