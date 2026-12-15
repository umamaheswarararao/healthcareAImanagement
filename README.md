# Healthcare Monitoring AI Agent

Starter workspace for a React + Vite frontend, FastAPI backend, and Supabase PostgreSQL database. The supplied project brief guides the module scope; implementation follows the updated stack agreed for this project.

## Runtime choices

- Node.js 26.13.0 is suitable for the current Vite version (Vite requires Node.js 20.19+ or 22.12+).
- The backend accepts Python 3.12 through 3.14 and deliberately excludes 3.15 until the wider AI dependency stack is confirmed. The Supabase Python client supports Python 3.12 and later.
- Git is available for version control.

## Frontend

From this folder:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. To check the production bundle:

```powershell
npm run build
```

The frontend uses React Router, Tailwind CSS, Lucide icons, and Recharts. The shared app shell includes responsive navigation, a DDInter interaction checker, and placeholder routes for planned health modules. The Phase 6 overview has interactive activity-period charts, summary cards, and a sample-data toggle. The sample values are explicitly labeled as illustrative and can be hidden.

For Supabase sign-in, copy the project `.env.example` to `.env` and set `VITE_SUPABASE_URL` plus the browser-safe `VITE_SUPABASE_PUBLISHABLE_KEY`. Copy `backend/.env.example` to `backend/.env`, then set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and the PostgreSQL `DATABASE_URL`. The frontend never uses a secret key. The Vite development server proxies `/api` requests to the local FastAPI server on port 8765.

## Deploying to Vercel

Deploy the frontend and API as two Vercel projects connected to this GitHub repository:

1. Frontend project: set the Root Directory to the repository root, use the Vite framework preset, build command `npm run build`, and output directory `dist`. `vercel.json` provides the SPA fallback for React Router deep links.
2. API project: set the Root Directory to `backend`. `backend/index.py` exports the FastAPI application for Vercel's Python runtime. Vercel reads the backend dependencies from `backend/pyproject.toml`.

Set the frontend project's Production environment variables to `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_API_BASE_URL` (the deployed API project's origin, without `/api/v1`). Set the API project's variables to `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`, and `CORS_ALLOWED_ORIGINS` (the exact deployed frontend origin). `DATABASE_URL` must use a Supabase PostgreSQL connection string compatible with SQLAlchemy/psycopg, for example `postgresql+psycopg://...`. Keep its password in Vercel settings only. Do not use a Supabase service-role key in the frontend.

After deployment, set Supabase Auth's Site URL to the production frontend URL and add the production URL to its redirect allowlist. Add only the Vercel preview patterns you intend to use. When environment variables change, redeploy so the new values are applied. See [Vercel's Vite guide](https://vercel.com/docs/frameworks/frontend/vite), [FastAPI guide](https://vercel.com/docs/frameworks/backend/fastapi), and [Supabase redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls).

## Backend

From this folder (using the installed Python 3.14 runtime, or Python 3.12/3.13):

```powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e ".[test]"
Copy-Item .env.example .env
python -m pytest
uvicorn app.main:app --reload
```

Visit `http://127.0.0.1:8765/health` or `http://127.0.0.1:8765/api/v1/health` for the health response and `http://127.0.0.1:8765/docs` for the API explorer. The API loads settings from `backend/.env`; database-backed routes use the SQLAlchemy session dependency and require a `DATABASE_URL`. The engine is created only when a database route requests a session. Never commit real credentials or put a service-role key in the frontend or `.env.example`.

Authenticated API routes accept the Supabase user's access token as `Authorization: Bearer <access-token>`. `GET /api/v1/auth/me` verifies it with Supabase Auth and returns the verified user ID and email. Routes that read or change rows in the `individual` schema must use the authenticated database-session dependency so PostgreSQL RLS receives the verified user identity; routes using this dependency also require the database login to be able to assume the `authenticated` role.

Phase 7 provides `GET` and `PUT /api/v1/profile/me` plus list/add/remove routes under `/api/v1/health-conditions`. These endpoints are user-scoped and use the RLS session dependency. The React profile page supports sign-in/account creation, editing the profile fields already defined in the database, and managing user-entered health-condition records.

## Database

The initial Supabase migration and schema notes are in `supabase/migrations/` and `database/README.md`. It defines the `individual` and `central` schemas, user-scoped row-level security, medication and fitness records, goals, reports, audit events, DDInter imports, and medical RAG documents. The migration is applied to the linked Mumbai project; its migration record, tables, row-level security policies, foreign keys, indexes, pgvector extension, and timestamp triggers were checked remotely.

## Agreed UI palette

- Forest: `#2D452F`
- Leaf: `#4C6C4B`
- Olive: `#8B9D4A`
- Pale green: `#CFE2CE`
- White: `#FFFFFF`
