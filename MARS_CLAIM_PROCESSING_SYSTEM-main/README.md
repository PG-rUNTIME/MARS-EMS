# MARS Claim Processing System

Full-stack claims processing app: React (Vite) frontend and Django REST API backend.

## Prerequisites

- **Node.js** 18+ (for the frontend)
- **Python** 3.12+ (for the backend)
- **Docker** (optional, for PostgreSQL — recommended)

## Run locally

### 1. Clone and install frontend dependencies

```bash
npm install
```

### 2. Set up the Python backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` as needed. For local development with Docker Postgres (default):

- Leave `USE_SQLITE` unset or set `USE_SQLITE=false`
- Ensure `POSTGRES_PORT=5434` matches `docker-compose.yml`

To run without Docker, set `USE_SQLITE=true` in `backend/.env` (uses `backend/db.sqlite3`).

### 3. Start the database

**Option A — PostgreSQL (recommended)**

```bash
docker compose up -d db
```

**Option B — SQLite**

Set `USE_SQLITE=true` in `backend/.env` and skip Docker.

### 4. Migrate and seed data

```bash
cd backend
source .venv/bin/activate
python manage.py migrate
python manage.py seed_mars
```

`seed_mars` creates default settings, tariffs, and admin users (see [Test accounts](#test-accounts) below).

### 5. Start the dev stack

From the project root:

```bash
npm run dev
```

This starts:

| Service | URL |
|---------|-----|
| Frontend (Vite) | http://localhost:5180 |
| Backend (Django) | http://localhost:8001 |

The Vite dev server proxies `/api` requests to Django on port **8001** (avoids conflicts with other apps on 8000/5173).

To override ports:

```bash
VITE_DEV_PORT=5190 VITE_API_PROXY=http://127.0.0.1:8002 npm run dev
```

### 6. Open the app

Go to **http://localhost:5180** and sign in with one of the test accounts below.

## Test accounts

These users are created by `python manage.py seed_mars`. All use the same password.

| Email | Password | Role |
|-------|----------|------|
| `admin@mars.co.zw` | `admin123` | admin |
| `cuthbertmuseng@gmail.com` | `admin123` | admin |
| `cuthbert.musengi@reseller.liquidc2.com` | `admin123` | admin |

Re-run `seed_mars` anytime to ensure settings, tariffs, and admin users exist. It will not reset passwords for users that already exist.

## Useful commands

```bash
npm run dev          # Frontend + backend
npm run dev:vite     # Frontend only
npm run dev:django   # Backend only
npm run build        # Production frontend build
npm run lint         # TypeScript check
```

## NH263 integration

For Health263 / NH263 API setup and Postman collections, see `backend/integrations/nh263/README.md`.
