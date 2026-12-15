-- Extend the DDInter model without rewriting the already-applied base migration.
-- The category CSVs contain drug IDs/names and risk levels; profile and detailed
-- interaction fields can be enriched from DDInter's corresponding detail pages.

create table central.ddinter_drugs (
  id uuid primary key default gen_random_uuid(),
  source_version text not null,
  ddinter_id text not null,
  generic_name text not null,
  drug_type text,
  pharmacological_summary text,
  atc_codes text[] not null default '{}',
  synonyms text[] not null default '{}',
  raw_record jsonb not null default '{}'::jsonb,
  imported_at timestamptz not null default now(),
  constraint ddinter_drugs_source_id_unique unique (source_version, ddinter_id),
  constraint ddinter_drugs_name_nonempty check (length(trim(generic_name)) > 0)
);

alter table central.ddinter_interactions
  alter column description drop not null,
  add column ddinter_id_a text,
  add column ddinter_id_b text,
  add column mechanism_category text,
  add column mechanism_description text,
  add column management_recommendation text,
  add column source_references jsonb not null default '[]'::jsonb,
  add column source_url text,
  add constraint ddinter_interactions_ids_paired check (
    (ddinter_id_a is null and ddinter_id_b is null)
    or (ddinter_id_a is not null and ddinter_id_b is not null)
  ),
  add constraint ddinter_interactions_drugs_distinct check (
    ddinter_id_a is null or ddinter_id_b is null or ddinter_id_a <> ddinter_id_b
  ),
  add constraint ddinter_interactions_drug_a_fk
    foreign key (source_version, ddinter_id_a)
    references central.ddinter_drugs (source_version, ddinter_id)
    on update cascade on delete restrict,
  add constraint ddinter_interactions_drug_b_fk
    foreign key (source_version, ddinter_id_b)
    references central.ddinter_drugs (source_version, ddinter_id)
    on update cascade on delete restrict,
  add constraint ddinter_interactions_references_array check (
    jsonb_typeof(source_references) = 'array'
  );

create index ddinter_drugs_name_idx on central.ddinter_drugs (lower(generic_name));
create index ddinter_drugs_synonyms_idx on central.ddinter_drugs using gin (synonyms);
create index ddinter_interactions_ddinter_a_idx
  on central.ddinter_interactions (source_version, ddinter_id_a);
create index ddinter_interactions_ddinter_b_idx
  on central.ddinter_interactions (source_version, ddinter_id_b);

grant select on central.ddinter_drugs to authenticated;
grant all privileges on central.ddinter_drugs to service_role;

comment on table central.ddinter_drugs is
  'DDInter drug identifiers and profile facts; preserve source attribution and license in dataset documentation.';
comment on column central.ddinter_interactions.source_record_id is
  'For DDInter CSV imports, construct a stable ID from both source drug IDs and source version; preserve source order in raw_record.';
