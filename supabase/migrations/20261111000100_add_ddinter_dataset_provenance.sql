create table central.ddinter_dataset_releases (
  source_version text primary key,
  release_date date not null,
  retrieved_at date not null,
  license text not null,
  attribution text not null,
  download_page text not null,
  included_categories text[] not null,
  is_complete boolean not null default false,
  exported_row_count integer not null check (exported_row_count >= 0),
  unique_interaction_count integer not null check (unique_interaction_count >= 0),
  unique_drug_count integer not null check (unique_drug_count >= 0),
  imported_at timestamptz not null default now(),
  constraint ddinter_dataset_categories_nonempty check (cardinality(included_categories) > 0)
);

grant select on central.ddinter_dataset_releases to authenticated;
grant all privileges on central.ddinter_dataset_releases to service_role;

comment on table central.ddinter_dataset_releases is
  'Provenance and verified category coverage for each imported DDInter export; a partial export must never imply absence proves safety.';
