#!/usr/bin/env bash
# deploy.sh - simple server side deployment script for mars-ems
#
# Usage:
#   chmod +x deploy.sh
#   ./deploy.sh [branch]
#
# Assumptions:
# - Git is installed and the repository has been cloned on the server
# - Docker & docker-compose are installed and the user can run them
# - A valid .env file exists in backend/ with all the required environment variables
# - Node.js (v18+), npm/yarn available for front‑end build
# - This script is executed from the repository root
#
# The script pulls the latest code, rebuilds the frontend, and recreates the
# docker-compose stack (Postgres, Redis, backend, nginx).  It also runs
# database migrations after the containers are up.

set -euo pipefail
branch=${1:-main}

echo "Deploying branch '${branch}'..."

# make sure we're in the repo root
cd "$(dirname "$0")"

# fetch and update
if git rev-parse --git-dir > /dev/null 2>&1; then
    git fetch origin "$branch"
    git checkout "$branch"
    git pull origin "$branch"
else
    echo "Not a git repository.  Aborting." >&2
    exit 1
fi

# build frontend
echo "Building frontend..."
cd frontend
if [ -f package.json ]; then
    npm ci
    npm run build
else
    echo "frontend/package.json not found, skipping frontend build" >&2
fi

# bring up the backend stack
echo "Starting docker-compose services..."
cd ../backend

docker-compose down || true
# rebuild images and start in detached mode

docker-compose up -d --build

# give the backend a moment to accept connections then run migrations
echo "Running database migrations..."
# the container is named 'mars_backend' in compose file

docker-compose exec -T backend alembic upgrade head || \
    echo "Migration command failed, check container logs" >&2

echo "Deployment finished successfully."
echo "Backend: http://<your-server-host>:8000/"  # adjust per configuration

# end of deploy.sh
