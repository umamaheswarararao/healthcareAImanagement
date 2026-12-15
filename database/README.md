# Database plan

Phase 2 creates two PostgreSQL schemas in the Supabase project:

- `individual` stores profiles and health records owned by one authenticated user.
- `central` stores shared medical reference material, DDInter interaction records, and RAG documents/chunks.

The first migration is `../supabase/migrations/20261109000100_create_healthcare_schemas.sql`. It defines the ownership relationships, indexes, update timestamps, the pgvector column for medical-document embeddings, and row-level security policies for personal records. The DDInter row keeps its source record and original JSON so its exact fields can be mapped after the selected DDInter download is inspected.

## Apply and verify

The Supabase CLI is installed as a project development dependency. This folder is linked to the Mumbai project (`hzoaxttjaxfwebajdnnx`), and the initial migration has been applied and verified there. To apply a future migration from this folder, use:

```powershell
npx supabase db push --remote
```

Keep credentials in your local `backend/.env`; do not paste the database password or service-role key into chat or commit them. The React app must never receive the service-role key. The API's later SQLAlchemy implementation must set the authenticated user's database claims for each transaction (or use a user-scoped Supabase client) so PostgreSQL RLS evaluates the real user identity.

The local Supabase API config exposes `individual` and `central` alongside `public`. For medical RAG, the selected local embedding pair is NCBI MedCPT: `ncbi/MedCPT-Query-Encoder` for queries and `ncbi/MedCPT-Article-Encoder` for document chunks. They share a 768-dimensional space; the documented inputs are capped at 64 tokens for queries and 512 for articles. MedCPT's reference retrieval uses inner product. The additive migration `../supabase/migrations/20261110000200_set_medical_embedding_model_and_dimension.sql` constrains the vector column to 768 dimensions and adds an HNSW inner-product index. It aborts if non-null embeddings already exist, so existing vectors cannot be silently relabeled or converted.

The CLI sign-in is stored in the current Windows user profile. If it expires, run `npx supabase login` from this folder and enter the verification code in the local terminal.

## Deliberate follow-ups

- DDInter 2.0 category CSVs expose source drug identifiers/names and a risk level; the inspected blood-category file has 15,140 rows and columns `DDInterID_A`, `Drug_A`, `DDInterID_B`, `Drug_B`, and `Level` (`Major`, `Moderate`, `Minor`, `Unknown`). It does not contain drug pharmacology summaries, interaction mechanisms, management advice, or citations. The new additive migration `../supabase/migrations/20261110000100_extend_ddinter_for_profiles_and_evidence.sql` adds profile/evidence fields for a later enrichment import. Leave these fields nullable when a source export does not provide them; never synthesize clinical detail.
- The official DDInter 2.0 download page currently lists eight ATC-category CSVs, while the official statistics page lists fourteen ATC categories. Full export coverage is not verified. Do not report a negative lookup as proof of safety or label a partial category import as a complete checker. The official terms specify CC BY-NC-SA 4.0; retain attribution and license information with project outputs, and keep use noncommercial unless a separate permission is obtained.
- Complete field and coverage inspection across the available DDInter files before loading them as a full local dataset. Drug detail pages can contain pharmacological summaries, mechanism/management details, and references, but verify an allowed retrieval/export method before building that enrichment step.
- Apply and verify the DDInter and MedCPT additive migrations against the linked remote database; the original migration is already applied and must remain unchanged.
- Generate and evaluate medical-document embeddings in Phase 11; use only matching MedCPT query/article encoders and preserve source metadata/citations.
- Add migrations for future schema changes; do not edit an already-applied migration.
- Exercise row-level policies with authenticated test users before exposing personal-data endpoints.
