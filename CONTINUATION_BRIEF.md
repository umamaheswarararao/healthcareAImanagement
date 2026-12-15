# Healthcare Monitoring AI Agent — Project Handoff

Use this brief to continue the project in a new ChatGPT work folder. Treat it as project context, not as permission to overwrite files, expose secrets, or skip verification.

## Project goal and working agreement

Build the user's final-year Healthcare Monitoring AI Agent project step by step, aligned with the supplied project PDF (`ty-1.pdf.pdf`). Do not invent scope that is not supported by that PDF or a later user decision. Do not claim a phase is complete until its deliverables have been implemented and the relevant checks have passed. Preserve existing files; do all work inside the dedicated project folder below. The parent ChatGPT mirror's `sources/` folder is read-only reference material.

The user wants to include a machine-learning algorithm in one of the 15 phases and use a sufficiently large dataset. Keep public research/training data separate from real user health records. Treat the ML output as informational activity recognition, not a medical diagnosis.

## Current project location

`C:\Users\umama\.codex\.chatgpt-projects\g-p-6af1e032714881918419c60e5f637131\healthcare-monitoring-ai-agent`

The folder was opened in VS Code. The parent folder also contains `sources/`, which must not be modified.

## Agreed technology stack

- Frontend: React + Vite, Tailwind CSS, Lucide React, Recharts
- Backend: Python FastAPI, Pydantic, SQLAlchemy
- Database and identity: Supabase PostgreSQL + Supabase Auth; PostgreSQL Row-Level Security (RLS)
- AI workflow: LangGraph, LangChain
- Medical retrieval: embeddings + PostgreSQL `pgvector`
- Drug interactions: DDInter 2.0 dataset/integration
- Data analysis: Pandas + NumPy; add scikit-learn for the planned activity-recognition model
- Source control: Git + GitHub

The original PDF described an earlier Streamlit/SQLite-or-PostgreSQL approach. The user later agreed to the updated React + FastAPI + Supabase stack; use the updated stack while retaining the PDF's actual project objectives and modules.

### UI palette

- Dark green: `#2D452F`
- Green: `#4C6C4B`
- Olive: `#8B9D4A`
- Pale green: `#CFE2CE`
- White: `#FFFFFF`

## Fifteen-phase roadmap

This is the roadmap previously agreed in the conversation. Maintain it as a checklist and update status only with evidence.

1. **Environment and project setup** — verify supported runtimes, create isolated project structure, start frontend and backend.
2. **Database architecture** — Supabase connection, individual/central schemas, tables, relationships, indexes, migrations, RLS.
3. **Backend development** — FastAPI structure, configuration, database integration, API foundation.
4. **Authentication and authorization** — Supabase Auth integration and server-side user authorization.
5. **Frontend foundation** — React app structure, routing/layout and palette-based UI foundation.
6. **Dashboard** — interactive main dashboard and visual summaries.
7. **Personal profile and health data** — user profile and personal health information flows.
8. **Medication management** — medication records, schedules and adherence tracking.
9. **DDInter drug interaction integration** — ingest/normalize relevant DDInter data and provide interaction lookup.
10. **Fitness monitoring + machine learning** — activity monitoring and a measured ML activity-recognition component.
11. **Medical RAG** — curated medical knowledge ingestion, chunking, embeddings, retrieval and grounded answers.
12. **LangGraph Agentic AI** — safe workflow and tools that call the implemented modules.
13. **Analytics and report generation** — trends and useful exportable reports.
14. **Testing and security verification** — functional, integration, RLS isolation, privacy and safety checks.
15. **Deployment preparation and documentation** — reproducible setup, deployment configuration, final report, diagrams and presentation materials as required by the PDF.

Note: the old roadmap called for deliverables such as DFD Level 0/1/2, UML diagrams, system architecture, final-year report and 20–25 slide presentation. Confirm those against the supplied PDF before treating each as in-scope.

## Recorded implementation and verification

### Phase 1 — environment and starter scaffold

Status: **complete based on the recorded checks**.

- Initial Windows environment showed Python 3.15.2, Node.js 26.13.0, npm 11.20.0 and Git 2.53.0.
- Python 3.15 was considered too new for a predictable AI/backend stack. Python 3.14.5 was later installed/used for this project; do not assume 3.15 compatibility.
- React/Vite starter scaffold and FastAPI health endpoint were created in the dedicated folder.
- Frontend `npm install` completed with zero reported vulnerabilities; `npm run build` succeeded.
- Backend virtual environment and FastAPI/SQLAlchemy/Supabase dependencies were installed. A pytest health test passed, `pip check` was clean, and a live `/health` check returned `{"status":"ok"}`.
- An earlier user update said Python 3.12 was missing and deferred backend checks at that point. Later recorded work used Python 3.14.5 and ran the checks above. Use the later verification as current, but re-check local state before relying on it.

### Supabase and Phase 2 database foundation

The user created a new Mumbai Supabase project after discussing that regions are difficult to change later. The original Sydney project was left untouched.

- Project: `Healthcare Monitoring AI-Agent`
- Region: Mumbai, South Asia (`ap-south-1`)
- Project ref: `hzoaxttjaxfwebajdnnx`
- The user completed Supabase CLI device authorization themselves. Never ask them to paste an access token or database password into chat.
- Supabase CLI `supabase@3.1.0` is installed in the app's development dependencies and the app is linked to the Mumbai project.
- Migration `supabase/migrations/20261109000100_create_healthcare_schemas.sql` was applied to the remote project with `supabase db push`.
- Read-only catalog checks recorded: `individual` and `central` schemas; 13 tables; nine RLS-enabled individual tables with nine `auth.uid()`-based owner policies; 14 foreign keys; 14 custom `_idx` indexes; `pgvector`; and five updated-at triggers.
- This confirms schema objects exist, but **does not prove cross-user isolation works end to end**. Exercise policies with authenticated test users in Phase 14 before storing personal health data.
- The project PDF's database-facing modules were reviewed against the base schema. The local API config exposes `individual` and `central`. A supplied DDInter category-B CSV was inspected; see the current source-verification note below.
- MedCPT was selected for RAG query/document embeddings at 768 dimensions; an additive migration for this design is staged locally. DDInter profile/evidence fields are also staged in a separate additive migration. Neither additive migration is confirmed applied remotely because the CLI's remote migration-history check stalled during login-role initialization.
- Still pending: reconcile/apply the additive migrations to the linked project and verify its catalog state. End-to-end RLS isolation tests remain planned for Phase 14 before any personal health data is stored.

Database migration file:
`supabase/migrations/20261109000100_create_healthcare_schemas.sql`

## ML and dataset decision to carry forward

Recommended placement: Phase 10, fitness/activity monitoring. Start with a scikit-learn Random Forest baseline using accelerometer/gyroscope windows and activity labels. Use a participant-wise train/test split (not random rows) to reduce leakage between the same person's sensor data. Report per-class precision/recall/F1 and a confusion matrix. Compare a simple baseline before considering more complex models.

Candidate datasets discussed:

- **UCI PAMAP2** — about 3.85 million sensor samples, 18 activities, three IMUs plus heart rate, nine participants, roughly 656 MB, CC BY 4.0. Suitable for a sizeable prototype; note the small participant cohort and missing values.
- **UCI HAR** — 10,299 examples from 30 volunteers across six activities, CC BY 4.0. Easier and smaller baseline/comparison dataset.
- **WISDM** — around 1.1 million labeled sensor examples. Check the dataset's current terms/readme before redistribution or committing its data to Git because its license was not clear on the cited page.

Sources (verify current download/terms when acquiring data):

- PAMAP2: https://archive.ics.uci.edu/dataset/231/pamap2+physical+activity+monitoring
- UCI HAR: https://archive.ics.uci.edu/dataset/240/human+activity+recognition+using+smartphones
- WISDM: https://www.cis.fordham.edu/wisdm/dataset.php

Do not upload identifiable patient data to these public dataset services. Do not mix public benchmark data with users' private records. Record dataset version, citation, license, preprocessing and subject split in project documentation. Avoid clinical or diagnostic claims from an activity classifier.

## User-confirmed functional requirements to carry forward (2026-11-10)

- The medication module should use DDInter data to give users medication-related information and check combinations in their medication list. Present supported interaction risk, mechanism, management information, and source references where available. DDInter includes drug profiles and pharmacological summaries in its web database, but verify which of those fields are actually available through the selected downloadable/API source before promising them in the app. Do not imply that a listed interaction or general pharmacological summary predicts what a medication will do for an individual user. DDInter's own terms warn that its coverage is incomplete and an absent interaction is not proof of safety.
- DDInter 2.0 data is licensed CC BY-NC-SA 4.0. Keep the dataset's attribution and license with imported data and any redistributed derived dataset; confirm the intended use remains within the noncommercial license before distribution. The official download page currently lists category CSV files; do not claim the import is complete until coverage and the actual CSV fields are verified.
- Medical RAG embedding design is selected: NCBI MedCPT query encoder (`ncbi/MedCPT-Query-Encoder`) plus article encoder (`ncbi/MedCPT-Article-Encoder`), which share a 768-dimensional space. Run both locally; encode document chunks with the article encoder and user questions with the query encoder. The query encoder accepts up to 64 tokens and the article encoder up to 512. Use inner-product retrieval as in the model's reference implementation. Migration `supabase/migrations/20261110000200_set_medical_embedding_model_and_dimension.sql` constrains vectors to 768 dimensions, records the document encoder, and adds HNSW; it aborts if embeddings already exist. This choice does not mark RAG implementation complete.
- Phase 10 should include the previously planned activity-recognition ML component using a sufficiently large public dataset. PAMAP2 remains the recommended primary candidate (about 3.85 million sensor samples, 18 activities, nine participants); use participant-wise evaluation and report per-class metrics. A Random Forest over windowed sensor features is the planned baseline, subject to dataset inspection and preprocessing.
- Also use UCI HAR as a 30-participant comparison dataset (10,299 preprocessed windows across six activities). Evaluate it separately using its subject-wise train/test split; do not combine its precomputed feature vectors with PAMAP2's raw sensor streams without explicit label and feature harmonization.
- Use model predictions to summarize the user's recognized activity and compare their measured progress with their own wellness goals. Do not present a population benchmark as a clinical fitness target, and do not describe the classifier as diagnosis or medical advice. Keep public training data and model artifacts separate from private user health records.

### Current DDInter source verification note

- The official DDInter 2.0 pages describe richer drug and interaction details, but the downloadable category CSVs contain only drug IDs/names and risk levels. DDInter warns its coverage is incomplete and missing results do not prove safety. The CSV import must not be presented as having mechanisms, management advice, or citations.
- On 2026-11-11, all eight category CSVs listed by the official download page were retrieved and validated. Their columns are `DDInterID_A`, `Drug_A`, `DDInterID_B`, `Drug_B`, and `Level`. They contain 222,383 source rows, 160,235 distinct pairs, and 1,939 drugs; 62,148 rows are duplicate pairs across categories. The export covers A/B/D/H/L/P/R/V. DDInter statistics list additional categories, so coverage is not complete.
- The export is licensed CC BY-NC-SA 4.0. Retain attribution and license with imported data and any redistribution; confirm intended use remains within the noncommercial license before distribution. Local copies are in `data/ddinter/raw/` and git-ignored; `data/ddinter/README.md` records source, retrieval date, license, coverage and limits.
- Migrations `20261110000100_extend_ddinter_for_profiles_and_evidence.sql`, `20261110000200_set_medical_embedding_model_and_dimension.sql`, and `20261111000100_add_ddinter_dataset_provenance.sql` were applied to the linked Supabase project on 2026-11-12. The MedCPT migration's empty-embedding guard passed. `backend/scripts/import_ddinter.py` populated the central reference tables. A read-only check returned 1,939 DDInter drugs, 160,235 interactions, and provenance counts of 222,383/160,235/1,939 with `is_complete=false`.
- Phase 9 — DDInter interaction integration — is complete for the currently downloadable CSV export. `npm run build` passed. On 2026-11-12, the running signed-in UI loaded the source status and active-medication check (the account had no current medications), searched DDInter for metformin and warfarin, and returned the selected-pair severity with the CSV evidence limitation. Live status and drug-search requests also passed through Vite's proxy. The integration covers only categories A/B/D/H/L/P/R/V and must be described as incomplete. The export lacks mechanisms, management advice and citations; the UI explicitly states that limitation and that missing results do not prove safety. The main frontend bundle still has a 510 kB advisory. The FastAPI backend is listening on port 8765 and Vite on 5173. Future source enrichment may add evidence fields when a suitable licensed dataset is available; this is not part of the verified CSV-backed scope.

## Current known open work

1. Project folder and database table intent have been inspected against the PDF; preserve all existing user work and do not modify `sources/`.
2. Frontend build, backend health test, and dependency check passed on 2026-11-10; the live backend listener could not be confirmed in this environment.
3. Phase 2's base migration and local schema config are in place. The staged MedCPT, DDInter profile/evidence, and provenance migrations are applied remotely. All eight currently listed DDInter category CSVs are imported as an explicitly incomplete reference dataset. Phase 9 is complete for the CSV-backed integration; richer evidence sourcing remains a possible enhancement and must not be implied by the current implementation.
4. Keep end-to-end RLS isolation verification in Phase 14, before personal health data is stored.
5. Do not expose Supabase URL keys, service-role keys, passwords, `.env` values or CLI tokens. Keep secrets in ignored local environment files and use least privilege.
6. Implement each phase incrementally, and update the phase tracker only after appropriate checks have passed.
7. Phase 3 has started: the backend now has environment-backed settings, a lazy SQLAlchemy PostgreSQL engine/session dependency, a versioned `/api/v1` router, typed health response, and the original `/health` URL retained. The dependency manifest includes Pydantic Settings and psycopg. Phase 3 is not complete: dependency installation and API/database smoke checks are still outstanding; no database credentials have been configured in this workspace.
8. Phase 4 has started: `GET /api/v1/auth/me` verifies bearer access tokens through Supabase Auth and returns only the verified user ID/email. A user-scoped SQLAlchemy dependency applies that verified ID and the `authenticated` PostgreSQL role as transaction-local RLS claims for `individual` schema access. This integration has not been exercised against the Supabase project; it requires `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DATABASE_URL`, and a database login permitted to assume the `authenticated` role. No sign-up/sign-in UI or user-data routes have been added yet.
9. Phase 5 is complete: the React app has BrowserRouter routes, a responsive shared navigation shell, the agreed green palette, Tailwind CSS and Lucide setup, an overview landing page, and clearly labeled placeholder routes for future modules. The interface contains no fabricated health data. `npm run build` passed and npm reported zero vulnerabilities after adding the UI dependencies. The overview was visually reviewed in the browser at `http://172.22.97.15:5173/`; use the active Vite URL printed in the terminal if the local network address changes.
10. Phase 6 is complete for the dashboard UI: the overview now has four summary cards, Recharts activity bars with 7/30/90-day period controls, a medication adherence donut, and example reminder rows. Demo values are visibly identified as illustrative and a working toggle removes them, returning all metrics and charts to empty states. `npm run build` passed with the dashboard split into a separate page chunk; browser review confirmed the 30-day selector and both sample-data states. The dashboard is still a presentation layer: user-record wiring depends on Phases 7–10.
11. Phase 7 has started: the profile page now includes Supabase sign-in/account creation, editable display name/date of birth/time zone, and user-entered health-condition records. FastAPI exposes `GET`/`PUT /api/v1/profile/me`, `GET`/`POST /api/v1/health-conditions`, and owner-scoped `DELETE /api/v1/health-conditions/{condition_id}`. The endpoints use the verified user ID and transaction-local RLS session. Frontend build passed; backend imports and OpenAPI route registration were checked; the profile setup screen was visually reviewed. Use Supabase's publishable key in the browser and API; compatibility remains for legacy anon-key variable names. The signup request sends email confirmation back to the current app origin, and the UI offers resend confirmation. Set Supabase Auth Site URL/redirect allowlist to the local app origin before resending. The user later configured local settings and confirmed sign-in; profile-specific database reads/writes and cross-user RLS ownership checks remain unverified. Phase 7 is paused at the user's request. No real personal health details were entered; the synthetic Phase 8 test record was removed.
12. Phase 7 remains paused by the user. Phase 8 — medication management — is complete based on these checks: the frontend production build passed; backend pytest passed (2 tests), `pip check` was clean, and the configured Supabase connection answered a harmless `SELECT 1`. After the user signed in, the medication and dose-log lists loaded from the authenticated API. A clearly labeled synthetic medication with a test schedule was created, moved to history and restored to current, and a skipped-dose entry was recorded; the user then confirmed the temporary record and its dose history were deleted successfully. The delete action was not independently observed because Windows Computer Use stopped on browser URL verification, so its completion is recorded as user-confirmed. No real medication details were used. Phase 7's profile/RLS ownership validation remains outstanding.
13. Phase 9 — DDInter interaction integration — is complete for the available export. Eight official CSVs are locally stored with attribution/license notes and imported after the additive migrations were applied. `backend/scripts/import_ddinter.py` validates all files, normalizes pair IDs, rejects inconsistent IDs/severity, is idempotent, and records coverage as incomplete. The API and signed-in UI provide source status, generic-name search, selected-pair checks and exact-name checks for current medications. Build passed; live UI checks on 2026-11-12 verified an empty current-medication list, successful metformin/warfarin searches, a selected-pair result, and visible severity/evidence-limit/safety messaging. No personal medication records were created or changed. The downloadable rows lack mechanisms, management advice and citations; the UI does not fabricate those fields. Future enrichment requires a suitable licensed source and must retain the explicit incomplete-coverage and no-result-is-not-safe cautions.

## Instructions for the next ChatGPT work folder

Start by reading this handoff and the project README, then inspect the existing files. Continue the same 15-phase plan without recreating the scaffold or overwriting user work. Confirm uncertain requirements against the PDF and ask only when a decision truly affects implementation. The user expects step-by-step, clear guidance and wants the work carried through with verification rather than stopping at advice.
