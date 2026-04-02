import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.api.v1 import auth, incidents, ambulances, crews, hospitals, medical_aids

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Start auto-escalation background monitor
    from app.database import AsyncSessionLocal
    from app.services.escalation_service import start_escalation_monitor
    escalation_task = asyncio.create_task(start_escalation_monitor(AsyncSessionLocal))

    yield

    # Shutdown: cancel background task + close DB engine
    escalation_task.cancel()
    try:
        await escalation_task
    except asyncio.CancelledError:
        pass
    from app.database import engine
    await engine.dispose()


app = FastAPI(
    title="MARS EMS API",
    description="Emergency Medical Services Management Platform — MARS Zimbabwe",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS — allow frontend dev server and any ngrok/production domains
# When CORS_ORIGINS=* (demo/ngrok mode), credentials must be False (browser requirement)
_cors_origins = settings.cors_origins_list
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials='*' not in _cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Auth"])
app.include_router(incidents.router, prefix="/api/v1/incidents", tags=["Incidents"])
app.include_router(ambulances.router, prefix="/api/v1/ambulances", tags=["Ambulances"])
app.include_router(crews.router, prefix="/api/v1/crews", tags=["Crews"])
app.include_router(hospitals.router, prefix="/api/v1/hospitals", tags=["Hospitals"])
app.include_router(medical_aids.router, prefix="/api/v1/medical-aids", tags=["Medical Aids"])


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok", "service": "mars-ems-backend"}
