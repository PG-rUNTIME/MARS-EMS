#!/usr/bin/env python3
"""
seed_data.py — Populate the database with demo data.

Demo users match frontend services/auth.ts mock accounts exactly.
Ambulances and incidents match frontend utils/mockData.ts shapes.
All data is Zimbabwe-context (Harare locations, ZW phone formats).

Usage (standalone):
    python scripts/seed_data.py

Or called from init_db.py via seed(engine).
"""
import asyncio
import os
import sys
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.security import hash_password
from app.models.ambulance import Ambulance
from app.models.crew import Crew
from app.models.incident import Incident
import app.models.incident_patient  # noqa: F401
import app.models.medical_aid_provider  # noqa: F401
from app.models.user import User


# ─── Demo Users (match frontend auth.ts mock accounts exactly) ───────────────

USERS = [
    {
        "id": "00000000-0000-0000-0000-000000000001",
        "email": "marcus.chen@emsplatform.io",
        "password": "demo1234",
        "name": "Marcus Chen",
        "role": "platform_admin",
        "tenant_id": None,
        "tenant_name": None,
    },
    {
        "id": "00000000-0000-0000-0000-000000000002",
        "email": "sarah.moyo@mars.co.zw",
        "password": "demo1234",
        "name": "Sarah Moyo",
        "role": "admin",
        "tenant_id": "MARS-001",
        "tenant_name": "MARS EMS Zimbabwe",
    },
    {
        "id": "00000000-0000-0000-0000-000000000003",
        "email": "john.ncube@mars.co.zw",
        "password": "demo1234",
        "name": "John Ncube",
        "role": "inventory",
        "tenant_id": "MARS-001",
        "tenant_name": "MARS EMS Zimbabwe",
    },
    {
        "id": "00000000-0000-0000-0000-000000000004",
        "email": "grace.mutasa@mars.co.zw",
        "password": "demo1234",
        "name": "Grace Mutasa",
        "role": "claims",
        "tenant_id": "MARS-001",
        "tenant_name": "MARS EMS Zimbabwe",
    },
    {
        "id": "00000000-0000-0000-0000-000000000005",
        "email": "alice.moyo@mars.co.zw",
        "password": "demo1234",
        "name": "Alice Moyo",
        "role": "claims_supervisor",
        "tenant_id": "MARS-001",
        "tenant_name": "MARS EMS Zimbabwe",
    },
    {
        "id": "00000000-0000-0000-0000-000000000006",
        "email": "michael.banda@mars.co.zw",
        "password": "demo1234",
        "name": "Michael Banda",
        "role": "dispatcher",
        "tenant_id": "MARS-001",
        "tenant_name": "MARS EMS Zimbabwe",
    },
    {
        "id": "00000000-0000-0000-0000-000000000007",
        "email": "david.mutasa@mars.co.zw",
        "password": "demo1234",
        "name": "David Mutasa",
        "role": "driver",
        "tenant_id": "MARS-001",
        "tenant_name": "MARS EMS Zimbabwe",
    },
    {
        "id": "00000000-0000-0000-0000-000000000008",
        "email": "nyasha.zvizhinji@mars.co.zw",
        "password": "demo1234",
        "name": "Nyasha Zvizhinji",
        "role": "inventory_supervisor",
        "tenant_id": "MARS-001",
        "tenant_name": "MARS EMS Zimbabwe",
    },
]

# ─── Ambulances (match frontend mockData.ts) ─────────────────────────────────

AMBULANCES = [
    {
        "id": "AMB001",
        "call_sign": "MARS-01",
        "status": "available",
        "type": "ALS",
        "base": "Harare Central",
        "location_lat": -17.8292,
        "location_lng": 31.0522,
        "crew": ["U002", "U003"],
        "last_maintenance": "2026-01-10",
        "tenant_id": "MARS-001",
    },
    {
        "id": "AMB002",
        "call_sign": "MARS-02",
        "status": "available",  # reset to available for fresh seed
        "type": "BLS",
        "base": "Harare Central",
        "location_lat": -17.8356,
        "location_lng": 31.0419,
        "crew": ["U004", "U005"],
        "last_maintenance": "2026-01-12",
        "tenant_id": "MARS-001",
    },
    {
        "id": "AMB003",
        "call_sign": "MARS-03",
        "status": "available",
        "type": "Critical Care",
        "base": "Avondale",
        "location_lat": -17.8145,
        "location_lng": 31.0494,
        "crew": ["U006"],
        "last_maintenance": "2026-01-08",
        "tenant_id": "MARS-001",
    },
    {
        "id": "AMB004",
        "call_sign": "MARS-04",
        "status": "available",
        "type": "Rapid Response",
        "base": "Eastlea",
        "location_lat": -17.8400,
        "location_lng": 31.0800,
        "crew": [],
        "last_maintenance": "2026-01-14",
        "tenant_id": "MARS-001",
    },
]

# ─── Crew Members (match frontend services/crews.ts exactly) ─────────────────

CREWS = [
    {
        "id": "U002",
        "name": "Dr. Tendai Chikowore",
        "role": "Emergency Physician",
        "qualification": "MBChB, FRCEM",
        "status": "on_duty",
        "phone": "+263 77 234 5678",
        "email": "tendai.chikowore@marsems.co.zw",
        "base": "Harare Central",
        "assigned_ambulance_id": "AMB001",
        "tenant_id": "MARS-001",
    },
    {
        "id": "U003",
        "name": "EMT Sarah Khumalo",
        "role": "EMT-Advanced",
        "qualification": "EMT-A Certified",
        "status": "on_duty",
        "phone": "+263 77 345 6789",
        "email": "sarah.khumalo@marsems.co.zw",
        "base": "Harare Central",
        "assigned_ambulance_id": "AMB001",
        "tenant_id": "MARS-001",
    },
    {
        "id": "U004",
        "name": "Paramedic John Ncube",
        "role": "Paramedic",
        "qualification": "ALS Certified",
        "status": "in_incident",
        "phone": "+263 77 456 7890",
        "email": "john.ncube@marsems.co.zw",
        "base": "Harare Central",
        "assigned_ambulance_id": "AMB002",
        "tenant_id": "MARS-001",
    },
    {
        "id": "U005",
        "name": "EMT Lisa Makoni",
        "role": "EMT-Basic",
        "qualification": "EMT-B Certified",
        "status": "in_incident",
        "phone": "+263 77 567 8901",
        "email": "lisa.makoni@marsems.co.zw",
        "base": "Harare Central",
        "assigned_ambulance_id": "AMB002",
        "tenant_id": "MARS-001",
    },
    {
        "id": "U006",
        "name": "Lead James Sibanda",
        "role": "Crew Lead",
        "qualification": "ALS + Leadership",
        "status": "in_incident",
        "phone": "+263 77 678 9012",
        "email": "james.sibanda@marsems.co.zw",
        "base": "Harare Central",
        "assigned_ambulance_id": "AMB003",
        "tenant_id": "MARS-001",
    },
]

# ─── Sample Incidents (Harare context) ────────────────────────────────────────
# Timestamps are computed at import time so incidents always appear "live" —
# INC001 = 14 min ago (just incoming), INC002 = 10 min ago (dispatched),
# INC003 = 25 min ago (completed, used for PCR / claims demo).

def _now():
    return datetime.now(timezone.utc)

def _ago(**kwargs):
    return _now() - timedelta(**kwargs)

def _fmt(dt):
    """HH:MM local-ish label for timeline strings."""
    return dt.strftime("%H:%M")

_t_inc001 = _ago(minutes=14)
_t_inc002_call = _ago(minutes=10)
_t_inc002_dispatch = _ago(minutes=8)
_t_inc002_enroute = _ago(minutes=7)
_t_inc003_call = _ago(minutes=25)
_t_inc003_dispatch = _ago(minutes=22)
_t_inc003_enroute = _ago(minutes=20)
_t_inc003_scene = _ago(minutes=13)
_t_inc003_stable = _ago(minutes=5)
_t_inc003_done = _ago(minutes=3)

INCIDENTS = [
    {
        "id": "INC001",
        "call_time": _t_inc001,
        "status": "incoming",
        "priority": "critical",
        "type": "Cardiac Arrest",
        "location_lat": -17.8356,
        "location_lng": 31.0419,
        "location_address": "123 Samora Machel Ave, Harare",
        "patient_name": "John Moyo",
        "patient_age": 58,
        "patient_gender": "Male",
        "patient_membership": "Health 263 - 123456789",
        "description": "Caller reports 58-year-old male experiencing severe chest pain radiating to left arm, shortness of breath, and profuse sweating. Patient is conscious but distressed. Wife states history of hypertension.",
        "notes": "Caller: Mrs Moyo, +263 77 123 4567",
        "timeline": [
            {"time": _fmt(_t_inc001), "event": "Call received", "user": "Michael Banda"},
        ],
        "tenant_id": "MARS-001",
    },
    {
        "id": "INC002",
        "call_time": _t_inc002_call,
        "status": "dispatched",
        "priority": "high",
        "type": "Motor Vehicle Accident",
        "location_lat": -17.8300,
        "location_lng": 31.0500,
        "location_address": "Borrowdale Rd & Enterprise Rd Intersection, Harare",
        "patient_name": None,
        "patient_age": None,
        "patient_gender": None,
        "patient_membership": None,
        "description": "Two-vehicle collision at major intersection. Caller reports at least 3 casualties, one unresponsive. Traffic backing up. Police notified.",
        "notes": "Caller: bystander, +263 77 234 5678",
        "assigned_ambulance_id": "AMB002",
        "timeline": [
            {"time": _fmt(_t_inc002_call), "event": "Call received", "user": "Michael Banda"},
            {"time": _fmt(_t_inc002_dispatch), "event": "Ambulance MARS-02 dispatched", "user": "Michael Banda"},
            {"time": _fmt(_t_inc002_enroute), "event": "En route to scene", "user": "David Mutasa"},
        ],
        "tenant_id": "MARS-001",
    },
    {
        "id": "INC003",
        "call_time": _t_inc003_call,
        "status": "completed",
        "priority": "medium",
        "type": "Diabetic Emergency",
        "location_lat": -17.8200,
        "location_lng": 31.0600,
        "location_address": "45 Fife Ave, Harare",
        "patient_name": "Grace Chikwanda",
        "patient_age": 42,
        "patient_gender": "Female",
        "patient_membership": "Ecosure - 987654321",
        "description": "Caller reports family member found unresponsive at home. Known diabetic. Last seen normal 2 hours ago.",
        "notes": "Resolved — patient stabilised with glucose administration",
        "timeline": [
            {"time": _fmt(_t_inc003_call), "event": "Call received", "user": "Michael Banda"},
            {"time": _fmt(_t_inc003_dispatch), "event": "Ambulance MARS-01 dispatched", "user": "Michael Banda"},
            {"time": _fmt(_t_inc003_enroute), "event": "En route to scene", "user": "David Mutasa"},
            {"time": _fmt(_t_inc003_scene), "event": "On scene", "user": "David Mutasa"},
            {"time": _fmt(_t_inc003_stable), "event": "Patient stabilised — no transport required", "user": "David Mutasa"},
            {"time": _fmt(_t_inc003_done), "event": "Patient care report submitted", "user": "David Mutasa"},
            {"time": _fmt(_t_inc003_done), "event": "Incident completed", "user": "System"},
        ],
        "patient_care_report": {
            "chiefComplaint": "Hypoglycaemia / altered consciousness",
            "presentingCondition": "Patient found unresponsive, GCS 8. Known Type 2 diabetic, last insulin 14 hours prior.",
            "vitals": {
                "bloodPressure": "100/70",
                "heartRate": 92,
                "respiratoryRate": 16,
                "oxygenSaturation": 97,
                "temperature": 36.8,
                "glucoseLevel": 1.8,
            },
            "patientHistory": {
                "allergies": ["Penicillin"],
                "medications": ["Metformin 500mg", "Insulin Glargine"],
                "medicalConditions": ["Type 2 Diabetes", "Hypertension"],
            },
            "physicalExam": "Diaphoretic, cool and clammy. Responsive to pain only on arrival.",
            "treatmentProvided": [
                "IV access established — right antecubital",
                "50% Dextrose 50ml IV administered",
                "Continuous glucose monitoring",
                "Patient regained consciousness within 5 minutes",
            ],
            "medicationsAdministered": [
                {"medication": "Dextrose 50%", "dose": "50ml", "route": "IV", "time": _fmt(_t_inc003_scene)},
            ],
            "patientDisposition": "Refused hospital transport. Remained with family. GP follow-up advised.",
            "responseTime": "7 minutes",
            "arrivalTime": _fmt(_t_inc003_scene),
            "departureTime": _fmt(_t_inc003_done),
        },
        "tenant_id": "MARS-001",
    },
]


async def seed(engine):
    SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with SessionLocal() as session:
        # Users
        existing_users = (await session.execute(select(User))).scalars().all()
        existing_user_ids = {str(user.id) for user in existing_users}
        missing_users = [u for u in USERS if u["id"] not in existing_user_ids]
        if missing_users:
            for u in missing_users:
                user = User(
                    id=u["id"],
                    email=u["email"],
                    hashed_password=hash_password(u["password"]),
                    name=u["name"],
                    role=u["role"],
                    tenant_id=u["tenant_id"],
                    tenant_name=u["tenant_name"],
                )
                session.add(user)
            await session.commit()
            print(f"  ✓ Seeded {len(missing_users)} users (password: demo1234)")
        else:
            print(f"  — Users already exist ({len(existing_users)} rows), skipping")

        # Ambulances
        existing_ambs = (await session.execute(select(Ambulance))).scalars().all()
        existing_amb_ids = {amb.id for amb in existing_ambs}
        missing_ambs = [a for a in AMBULANCES if a["id"] not in existing_amb_ids]
        if missing_ambs:
            for a in missing_ambs:
                amb = Ambulance(**a)
                session.add(amb)
            await session.commit()
            print(f"  ✓ Seeded {len(missing_ambs)} ambulances")
        else:
            print(f"  — Ambulances already exist ({len(existing_ambs)} rows), skipping")

        # Incidents
        existing_incs = (await session.execute(select(Incident))).scalars().all()
        existing_inc_ids = {inc.id for inc in existing_incs}
        missing_incs = [i for i in INCIDENTS if i["id"] not in existing_inc_ids]
        if missing_incs:
            for i in missing_incs:
                inc = Incident(**i)
                session.add(inc)
            await session.commit()
            print(f"  ✓ Seeded {len(missing_incs)} incidents")
        else:
            print(f"  — Incidents already exist ({len(existing_incs)} rows), skipping")

        # Crew members
        existing_crew = (await session.execute(select(Crew))).scalars().all()
        existing_crew_ids = {crew.id for crew in existing_crew}
        missing_crew = [c for c in CREWS if c["id"] not in existing_crew_ids]
        if missing_crew:
            for c in missing_crew:
                crew = Crew(**c)
                session.add(crew)
            await session.commit()
            print(f"  ✓ Seeded {len(missing_crew)} crew members")
        else:
            print(f"  — Crew already exist ({len(existing_crew)} rows), skipping")


async def main():
    import app.models.user                  # noqa: F401
    import app.models.ambulance             # noqa: F401
    import app.models.incident              # noqa: F401
    import app.models.hospital              # noqa: F401
    import app.models.incident_patient      # noqa: F401
    import app.models.medical_aid_provider  # noqa: F401

    from app.config import get_settings
    settings = get_settings()
    engine = create_async_engine(settings.database_url, echo=False)
    await seed(engine)
    await engine.dispose()
    print("Seed complete.")


if __name__ == "__main__":
    asyncio.run(main())
