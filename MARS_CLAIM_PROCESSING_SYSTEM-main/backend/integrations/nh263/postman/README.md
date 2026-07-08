# MARS NH263 - Postman collection

Postman v2.1.0 collection + environment for the NH263 routes on the MARS backend.

## Files

- `mars-nh263.postman_collection.json` — requests grouped into **Setup**, **NH263**, and **Negative tests**
- `mars-nh263.postman_environment.json` — `base_url`, login credentials, `token`, `nh263_access_token`, member vars

## Import

1. **File → Import** and add both JSON files.
2. Select environment **MARS NH263 - Local** in the top-right switcher.

## Prerequisites

Fill in `NH263_*` in `backend/.env` (see `../README.md`). **Important:** `NH263_IAM_BASE_URL` must be the IAM host (`https://iams.peek.health263.co.zw`), not Nexus. Use `NH263_BASIC_AUTH_TOKEN` if NH263 gave you a pre-encoded Basic value.

Start the backend:

```bash
cd backend
source .venv/bin/activate
python manage.py seed_mars   # once
python manage.py runserver
```

## Recommended run order

| Step | Folder | Request | Sets |
|------|--------|---------|------|
| 1 | Setup | Health: API Root | — |
| 2 | Setup | Auth: Login | `{{token}}` (MARS JWT) |
| 3 | NH263 | Get Token | `{{nh263_access_token}}` |
| 4 | NH263 | Member Lookup | — |
| 5 | NH263 | Claim Process | — |
| 6 | NH263 | Claim Process with Lookup | — |

Optional: **Get Token (force refresh)** or **Get Token (POST refresh)** to bypass the server-side token cache.

**Negative tests** folder: auth/validation checks (401/400) — run anytime.

## Environment variables

| Variable | Default | Notes |
|----------|---------|-------|
| `base_url` | `http://localhost:8000` | Backend root |
| `email` | `admin@mars.co.zw` | Seeded admin (`seed_mars`) |
| `password` | `admin123` | Seeded password |
| `token` | (empty) | Set by **Auth: Login** — used as Bearer on all NH263 calls |
| `nh263_access_token` | (empty) | Set by **Get Token** — NH263 OAuth token (for debugging) |
| `member_number` | `123456` | Member lookup + claim bodies |
| `member_suffix` | `01` | |
| `fund_code` | `MEDX` | |

Re-run **Auth: Login** if the MARS JWT expires.

## API routes covered

| Method | Path |
|--------|------|
| GET | `/api/nh263/token` (`?refresh=true` optional) |
| POST | `/api/nh263/token` (`{"refresh": true}` optional) |
| POST | `/api/nh263/members/lookup` |
| POST | `/api/nh263/claims/process` |
| POST | `/api/nh263/claims/process-with-lookup` |
