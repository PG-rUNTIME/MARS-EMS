# MARS EMS Platform - Monorepo

## Structure
- backend/ - FastAPI application
- frontend/ - React application (extract Figma zip here)
- nginx/ - Routing configuration

## Next Steps
1. Extract your Figma frontend files into frontend/
2. Copy backend files (22 files coming)
3. Configure environment variables
4. Run: docker-compose up -d

### Deploying on a Server
A simple wrapper script (`deploy.sh`) lives at the repo root and can be used on any machine that has
Docker, `git`, and Node.js installed.  It will pull the specified branch, build the frontend, and bring
up the backend stack (Postgres, Redis, FastAPI, Nginx) via `docker-compose`.

```bash
# make the script executable once
chmod +x deploy.sh
# on the server clone the repo or pull updates, then run
./deploy.sh [branch]
```

The script expects a valid `.env` file in `backend/` and will run any outstanding Alembic migrations.
It can be run manually or wired into a git hook/CI pipeline so that a `git pull` triggers a deployment.
