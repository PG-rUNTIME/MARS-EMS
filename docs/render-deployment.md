# Render Deployment

This project can run on Render with the frontend as a Static Site and the API as a Docker Web Service.

## Services

Create these Render resources from the GitHub repository:

1. Static Site
   - Root directory: `frontend`
   - Build command: `npm ci && npm run build`
   - Publish directory: `dist`
   - Environment variable: `VITE_API_BASE_URL=https://<api-service>.onrender.com/api/v1`

2. Web Service
   - Root directory: `backend`
   - Runtime: Docker
   - Health check path: `/health`
   - Environment variables:
     - `APP_ENV=production`
     - `SECRET_KEY=<generated 32+ character secret>`
     - `DATABASE_URL=<Render PostgreSQL internal database URL>`
     - `REDIS_URL=<Render Redis internal connection string>`
     - `CORS_ORIGINS=https://<frontend-static-site>.onrender.com`

3. PostgreSQL
   - Use Render PostgreSQL and attach its internal database URL to the API as `DATABASE_URL`.
   - The API normalizes Render's standard PostgreSQL URL format for async SQLAlchemy.

4. Redis
   - Use Render Redis and attach its internal connection string to the API as `REDIS_URL`.

## GitHub Actions Delivery

The workflow at `.github/workflows/webapp.yml` builds the frontend, compiles the backend, and then triggers Render deploy hooks on pushes to `main`.

Add these GitHub repository secrets after creating the Render services:

- `RENDER_BACKEND_DEPLOY_HOOK_URL`
- `RENDER_FRONTEND_DEPLOY_HOOK_URL`

Render can also auto-deploy directly from GitHub. If auto-deploy is set to deploy after CI checks pass, this workflow becomes the gate that prevents failed builds from shipping.
