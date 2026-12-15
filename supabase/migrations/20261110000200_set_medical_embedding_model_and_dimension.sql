-- MedCPT's query and article encoders share a 768-dimensional vector space.
-- Refuse to relabel or cast existing embeddings whose model is not recorded.

do $$
begin
  if exists (
    select 1
    from central.medical_document_chunks
    where embedding is not null
  ) then
    raise exception
      'Cannot set MedCPT dimensions while embeddings already exist; inspect and re-embed them first.';
  end if;
end;
$$;

alter table central.medical_document_chunks
  alter column embedding type extensions.vector(768)
    using embedding::extensions.vector(768),
  add column embedding_model text not null
    default 'ncbi/MedCPT-Article-Encoder';

create index medical_chunks_embedding_hnsw_idx
  on central.medical_document_chunks
  using hnsw (embedding extensions.vector_ip_ops);

comment on column central.medical_document_chunks.embedding_model is
  'Document encoder used for this chunk; queries must use the matching MedCPT query encoder.';
