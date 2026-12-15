-- Base database for the Healthcare Monitoring AI Agent.
-- Personal records are isolated in `individual`; shared reference material is in `central`.

create schema if not exists individual;
create schema if not exists central;
create extension if not exists vector with schema extensions;

create or replace function individual.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = statement_timestamp();
  return new;
end;
$$;

create table individual.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  date_of_birth date,
  timezone text not null default 'UTC',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_nonempty check (display_name is null or length(trim(display_name)) > 0)
);

create table individual.health_conditions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  status text not null default 'active' check (status in ('active', 'resolved', 'historical')),
  diagnosed_on date,
  notes text,
  source text not null default 'user_entered',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint health_conditions_name_nonempty check (length(trim(name)) > 0),
  constraint health_conditions_id_user_unique unique (id, user_id)
);

create table individual.medications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  strength text,
  dosage_amount numeric(12, 3),
  dosage_unit text,
  route text,
  instructions text,
  prescriber text,
  start_date date,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint medications_name_nonempty check (length(trim(name)) > 0),
  constraint medications_dosage_positive check (dosage_amount is null or dosage_amount > 0),
  constraint medications_date_order check (end_date is null or start_date is null or end_date >= start_date),
  constraint medications_id_user_unique unique (id, user_id)
);

create table individual.medication_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  medication_id uuid not null,
  schedule_details text not null,
  local_times time[] not null default '{}',
  days_of_week smallint[] not null default '{0,1,2,3,4,5,6}',
  starts_on date not null default current_date,
  ends_on date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint medication_schedules_medication_owner_fk
    foreign key (medication_id, user_id)
    references individual.medications (id, user_id) on delete cascade,
  constraint medication_schedules_details_nonempty check (length(trim(schedule_details)) > 0),
  constraint medication_schedules_date_order check (ends_on is null or ends_on >= starts_on),
  constraint medication_schedules_days_valid check (
    cardinality(days_of_week) between 1 and 7
    and 0 <= all(days_of_week)
    and 6 >= all(days_of_week)
  ),
  constraint medication_schedules_id_user_unique unique (id, user_id)
);

create table individual.medication_dose_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  medication_id uuid not null,
  schedule_id uuid,
  scheduled_for timestamptz not null,
  status text not null check (status in ('taken', 'missed', 'skipped')),
  responded_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  constraint medication_dose_logs_medication_owner_fk
    foreign key (medication_id, user_id)
    references individual.medications (id, user_id) on delete cascade,
  constraint medication_dose_logs_schedule_owner_fk
    foreign key (schedule_id, user_id)
    references individual.medication_schedules (id, user_id) on delete set null (schedule_id),
  constraint medication_dose_logs_one_response_per_schedule unique (schedule_id, scheduled_for)
);

create table individual.fitness_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  metric_type text not null,
  value numeric(14, 4) not null,
  unit text not null,
  recorded_at timestamptz not null,
  source text not null default 'user_entered',
  source_record_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint fitness_entries_value_nonnegative check (value >= 0),
  constraint fitness_entries_metric_nonempty check (length(trim(metric_type)) > 0),
  constraint fitness_entries_unit_nonempty check (length(trim(unit)) > 0)
);

create table individual.wellness_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  metric_type text not null,
  target_value numeric(14, 4) not null check (target_value > 0),
  unit text not null,
  period text not null check (period in ('daily', 'weekly', 'monthly', 'custom')),
  starts_on date not null default current_date,
  ends_on date,
  status text not null default 'active' check (status in ('active', 'completed', 'paused', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint wellness_goals_date_order check (ends_on is null or ends_on >= starts_on)
);

create table individual.health_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  report_type text not null,
  period_start date,
  period_end date,
  content jsonb not null,
  generated_at timestamptz not null default now(),
  constraint health_reports_period_order check (period_end is null or period_start is null or period_end >= period_start)
);

create table individual.audit_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null,
  resource_type text,
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create table central.ddinter_interactions (
  id uuid primary key default gen_random_uuid(),
  source_record_id text not null,
  source_version text not null,
  drug_a_name text not null,
  drug_b_name text not null,
  severity text,
  description text not null,
  raw_record jsonb not null default '{}'::jsonb,
  imported_at timestamptz not null default now(),
  constraint ddinter_interactions_source_record_unique unique (source_version, source_record_id),
  constraint ddinter_interactions_distinct_drugs check (lower(drug_a_name) <> lower(drug_b_name))
);

create table central.medical_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  base_url text,
  description text,
  trust_notes text,
  created_at timestamptz not null default now(),
  constraint medical_sources_name_nonempty check (length(trim(name)) > 0)
);

create table central.medical_documents (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references central.medical_sources (id) on delete restrict,
  external_id text,
  title text not null,
  document_url text,
  checksum text,
  published_at timestamptz,
  license text,
  metadata jsonb not null default '{}'::jsonb,
  ingested_at timestamptz not null default now(),
  constraint medical_documents_source_checksum_unique unique (source_id, checksum),
  constraint medical_documents_title_nonempty check (length(trim(title)) > 0)
);

create table central.medical_document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references central.medical_documents (id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null,
  embedding extensions.vector,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint medical_document_chunks_document_index_unique unique (document_id, chunk_index),
  constraint medical_document_chunks_content_nonempty check (length(trim(content)) > 0)
);

create index health_conditions_user_status_idx on individual.health_conditions (user_id, status);
create index medications_user_active_idx on individual.medications (user_id, is_active);
create index medication_schedules_user_active_idx on individual.medication_schedules (user_id, is_active);
create index dose_logs_user_scheduled_idx on individual.medication_dose_logs (user_id, scheduled_for desc);
create index dose_logs_medication_scheduled_idx on individual.medication_dose_logs (medication_id, scheduled_for desc);
create index fitness_entries_user_recorded_idx on individual.fitness_entries (user_id, recorded_at desc);
create index fitness_entries_user_metric_recorded_idx on individual.fitness_entries (user_id, metric_type, recorded_at desc);
create index wellness_goals_user_status_idx on individual.wellness_goals (user_id, status);
create index health_reports_user_generated_idx on individual.health_reports (user_id, generated_at desc);
create index audit_events_user_occurred_idx on individual.audit_events (user_id, occurred_at desc);
create index ddinter_interactions_drug_a_idx on central.ddinter_interactions (lower(drug_a_name));
create index ddinter_interactions_drug_b_idx on central.ddinter_interactions (lower(drug_b_name));
create index medical_documents_source_idx on central.medical_documents (source_id);
create index medical_chunks_document_idx on central.medical_document_chunks (document_id, chunk_index);

create trigger profiles_set_updated_at before update on individual.profiles
for each row execute function individual.set_updated_at();
create trigger conditions_set_updated_at before update on individual.health_conditions
for each row execute function individual.set_updated_at();
create trigger medications_set_updated_at before update on individual.medications
for each row execute function individual.set_updated_at();
create trigger medication_schedules_set_updated_at before update on individual.medication_schedules
for each row execute function individual.set_updated_at();
create trigger wellness_goals_set_updated_at before update on individual.wellness_goals
for each row execute function individual.set_updated_at();

alter table individual.profiles enable row level security;
alter table individual.health_conditions enable row level security;
alter table individual.medications enable row level security;
alter table individual.medication_schedules enable row level security;
alter table individual.medication_dose_logs enable row level security;
alter table individual.fitness_entries enable row level security;
alter table individual.wellness_goals enable row level security;
alter table individual.health_reports enable row level security;
alter table individual.audit_events enable row level security;

create policy profiles_owner_all on individual.profiles
for all to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy conditions_owner_all on individual.health_conditions
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy medications_owner_all on individual.medications
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy schedules_owner_all on individual.medication_schedules
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy dose_logs_owner_all on individual.medication_dose_logs
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy fitness_owner_all on individual.fitness_entries
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy goals_owner_all on individual.wellness_goals
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy reports_owner_all on individual.health_reports
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy audit_events_owner_read on individual.audit_events
for select to authenticated
using (user_id = (select auth.uid()));

grant usage on schema individual, central to authenticated, service_role;
grant select, insert, update, delete on all tables in schema individual to authenticated;
revoke insert, update, delete on individual.audit_events from authenticated;
grant select on all tables in schema central to authenticated;
grant all privileges on all tables in schema individual, central to service_role;
grant usage, select on all sequences in schema individual to service_role;
grant execute on function individual.set_updated_at() to authenticated, service_role;
