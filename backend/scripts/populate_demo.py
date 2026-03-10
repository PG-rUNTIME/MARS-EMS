#!/usr/bin/env python3
"""
populate_demo.py — Insert 6 active + 5 completed demo incidents for dispatcher/driver demo.

Active incidents use MARS-01 through MARS-06.
David Mutasa (driver) is assigned to MARS-01 and MARS-02 incidents.
Run inside the container: docker exec mars_backend python scripts/populate_demo.py
"""
import asyncio
import os
import sys
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.database import engine
# Import all models so SQLAlchemy resolves FK relationships
import app.models.user  # noqa: F401
import app.models.ambulance  # noqa: F401
import app.models.crew  # noqa: F401
import app.models.assignment  # noqa: F401
from app.models.incident import Incident
from app.models.ambulance import Ambulance
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

def ts(minutes_ago: int) -> datetime:
    return datetime.now(timezone.utc) - timedelta(minutes=minutes_ago)

def hm(minutes_ago: int) -> str:
    t = datetime.now(timezone.utc) - timedelta(minutes=minutes_ago)
    return t.strftime("%H:%M")

# ─── 6 Active Incidents ───────────────────────────────────────────────────────
# Crew pattern: 2 EMT IDs stored in crew field (displayed as crew).
# Driver is named in the timeline — drivers are user-role accounts, not crew records.
# INC002 & INC003: David Mutasa drives (demo driver account).
# All others: named driver in timeline only.

ACTIVE_INCIDENTS = [
    # INC002 — MARS-01 — called 31 mins ago — CRITICAL cardiac arrest
    # Driver: David Mutasa | EMT: Sarah Khumalo (U003), Lead James Sibanda (U006)
    {
        "id": "INC002",
        "call_time_offset": 31,          # minutes ago
        "status": "on_scene",
        "priority": "critical",
        "type": "Cardiac Arrest",
        "location_address": "14 Borrowdale Road, Borrowdale, Harare",
        "location_lat": -17.7534,
        "location_lng": 31.0989,
        "patient_name": "George Mupfumi",
        "patient_age": 71,
        "patient_gender": "Male",
        "patient_membership": "CIMAS",
        "description": "Elderly male found unresponsive by wife. CPR in progress on arrival of call.",
        "notes": "Family performing CPR. AED on scene. Defib shock delivered x1.",
        "caller_name": "Ruth Mupfumi",
        "caller_phone": "+263 77 112 3344",
        "assigned_ambulance_id": "AMB001",
        "crew": ["U003", "U006"],
        "timeline": [
            {"time": hm(31), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(30), "event": "Ambulance MARS-01 dispatched — Driver: David Mutasa, EMT Sarah Khumalo, Lead James Sibanda", "user": "Michael Banda"},
            {"time": hm(22), "event": "Status changed to en_route", "user": "David Mutasa"},
            {"time": hm(14), "event": "Status changed to on_scene", "user": "David Mutasa"},
        ],
    },
    # INC003 — MARS-02 — called 52 mins ago — HIGH MVA
    # Driver: David Mutasa | EMT: Paramedic John Ncube (U004), EMT Lisa Makoni (U005)
    {
        "id": "INC003",
        "call_time_offset": 52,
        "status": "transporting",
        "priority": "high",
        "type": "Motor Vehicle Accident",
        "location_address": "Samora Machel Avenue & 3rd Street, Harare CBD",
        "location_lat": -17.8313,
        "location_lng": 31.0498,
        "patient_name": "Unidentified Male",
        "patient_age": 35,
        "patient_gender": "Male",
        "patient_membership": None,
        "description": "2-vehicle collision. Patient trapped. Fire brigade assisted extraction.",
        "notes": "Head trauma, suspected internal bleeding. En route to Parirenyatwa A&E.",
        "caller_name": "ZRP Traffic Unit",
        "caller_phone": "+263 24 700 4333",
        "assigned_ambulance_id": "AMB002",
        "crew": ["U004", "U005"],
        "timeline": [
            {"time": hm(52), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(51), "event": "Ambulance MARS-02 dispatched — Driver: David Mutasa, Paramedic John Ncube, EMT Lisa Makoni", "user": "Michael Banda"},
            {"time": hm(44), "event": "Status changed to en_route", "user": "David Mutasa"},
            {"time": hm(33), "event": "Status changed to on_scene", "user": "David Mutasa"},
            {"time": hm(11), "event": "Status changed to transporting", "user": "David Mutasa"},
        ],
    },
    # INC004 — MARS-03 — called 9 mins ago — CRITICAL respiratory distress
    # Driver: Takudzwa Moyo | EMT: EMT Sarah Khumalo (U003), Lead James Sibanda (U006)
    {
        "id": "INC004",
        "call_time_offset": 9,
        "status": "en_route",
        "priority": "critical",
        "type": "Respiratory Distress",
        "location_address": "32 Fife Avenue, Belgravia, Harare",
        "location_lat": -17.8174,
        "location_lng": 31.0443,
        "patient_name": "Blessing Nyamukapa",
        "patient_age": 58,
        "patient_gender": "Female",
        "patient_membership": "Medcure",
        "description": "Severe asthma attack. Patient conscious but struggling to breathe. O2 sats at 82%.",
        "notes": "Known asthmatic. Nebuliser prepared on unit. ETA 4 mins.",
        "caller_name": "Dr. Kudzai Moyo",
        "caller_phone": "+263 24 252 511",
        "assigned_ambulance_id": "AMB003",
        "crew": ["U003", "U006"],
        "timeline": [
            {"time": hm(9), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(8), "event": "Ambulance MARS-03 dispatched — Driver: Takudzwa Moyo, EMT Sarah Khumalo, Lead James Sibanda", "user": "Michael Banda"},
            {"time": hm(5), "event": "Status changed to en_route", "user": "Takudzwa Moyo"},
        ],
    },
    # INC005 — MARS-04 — called 6 mins ago — MEDIUM obstetric
    # Driver: Farai Chikomo | EMT: EMT Lisa Makoni (U005), Paramedic John Ncube (U004)
    {
        "id": "INC005",
        "call_time_offset": 6,
        "status": "dispatched",
        "priority": "medium",
        "type": "Obstetric Emergency",
        "location_address": "32 Seke Road, Highfield, Harare",
        "location_lat": -17.8789,
        "location_lng": 31.0231,
        "patient_name": "Chiedza Moyo",
        "patient_age": 26,
        "patient_gender": "Female",
        "patient_membership": "PSMAS",
        "description": "35-week pregnancy. Contractions 3 mins apart. Waters broken at home.",
        "notes": "First pregnancy. Husband on scene. Sally Mugabe Hospital maternity ward alerted.",
        "caller_name": "Tinashe Moyo",
        "caller_phone": "+263 71 456 7891",
        "assigned_ambulance_id": "AMB004",
        "crew": ["U005", "U004"],
        "timeline": [
            {"time": hm(6), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(5), "event": "Ambulance MARS-04 dispatched — Driver: Farai Chikomo, EMT Lisa Makoni, Paramedic John Ncube", "user": "Michael Banda"},
        ],
    },
    # INC006 — MARS-05 — called 25 mins ago — URGENT chest pain
    # Driver: Nomsa Dube | EMT: Lead James Sibanda (U006), EMT Sarah Khumalo (U003)
    {
        "id": "INC006",
        "call_time_offset": 25,
        "status": "on_scene",
        "priority": "urgent",
        "type": "Chest Pain / Suspected MI",
        "location_address": "Eastgate Mall, Robert Mugabe Road, Harare",
        "location_lat": -17.8317,
        "location_lng": 31.0589,
        "patient_name": "Francis Chigwedere",
        "patient_age": 55,
        "patient_gender": "Male",
        "patient_membership": "CIMAS",
        "description": "Male collapsed in shopping centre. Conscious, severe chest pain radiating to left arm. Diaphoretic.",
        "notes": "12-lead ECG shows ST elevation. Possible STEMI. Cath lab at Parirenyatwa on standby.",
        "caller_name": "Security Guard, Eastgate",
        "caller_phone": "+263 77 890 1234",
        "assigned_ambulance_id": "AMB005",
        "crew": ["U006", "U003"],
        "timeline": [
            {"time": hm(25), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(24), "event": "Ambulance MARS-05 dispatched — Driver: Nomsa Dube, Lead James Sibanda, EMT Sarah Khumalo", "user": "Michael Banda"},
            {"time": hm(17), "event": "Status changed to en_route", "user": "Nomsa Dube"},
            {"time": hm(9),  "event": "Status changed to on_scene", "user": "Nomsa Dube"},
        ],
    },
    # INC007 — MARS-06 — called 4 mins ago — LOW patient transfer
    # Driver: Blessing Mutisi | EMT: Paramedic John Ncube (U004), EMT Lisa Makoni (U005)
    {
        "id": "INC007",
        "call_time_offset": 4,
        "status": "dispatched",
        "priority": "low",
        "type": "Patient Transfer",
        "location_address": "Parirenyatwa Group of Hospitals, Mazowe Street, Harare",
        "location_lat": -17.8148,
        "location_lng": 31.0401,
        "patient_name": "Agnes Dube",
        "patient_age": 67,
        "patient_gender": "Female",
        "patient_membership": "PSMAS",
        "description": "Post-op transfer from Parirenyatwa to Avenues Clinic for specialist review.",
        "notes": "Stable. Requires wheelchair. Family will meet at destination. No oxygen required.",
        "caller_name": "Ward Sister, Parirenyatwa",
        "caller_phone": "+263 24 701 8111",
        "assigned_ambulance_id": "AMB006",
        "crew": ["U004", "U005"],
        "timeline": [
            {"time": hm(4), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(3), "event": "Ambulance MARS-06 dispatched — Driver: Blessing Mutisi, Paramedic John Ncube, EMT Lisa Makoni", "user": "Michael Banda"},
        ],
    },
]

# ─── 5 Completed Incidents ────────────────────────────────────────────────────
# Spread across today: earliest ~4.5 hrs ago, latest ~45 mins ago.
# Each has 1 Driver + 2 EMTs named in timeline. call_time_offset in minutes.

COMPLETED_INCIDENTS = [
    # INC008 — completed ~45 mins ago — CRITICAL drowning
    # Driver: David Mutasa | EMT: EMT Sarah Khumalo, Lead James Sibanda
    {
        "id": "INC008",
        "call_time_offset": 112,
        "status": "completed",
        "priority": "critical",
        "type": "Drowning",
        "location_address": "Rainbow Towers Hotel Pool, Pennefather Avenue, Harare",
        "location_lat": -17.8289,
        "location_lng": 31.0512,
        "patient_name": "Simba Hove",
        "patient_age": 8,
        "patient_gender": "Male",
        "patient_membership": "CIMAS",
        "description": "Child recovered from hotel pool. Unconscious on recovery. CPR initiated by lifeguard.",
        "notes": "Patient resuscitated on scene. Transported to Parirenyatwa Paediatric ICU.",
        "caller_name": "Hotel Reception",
        "caller_phone": "+263 24 779 4500",
        "assigned_ambulance_id": None,
        "crew": [],
        "timeline": [
            {"time": hm(112), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(111), "event": "Ambulance MARS-01 dispatched — Driver: David Mutasa, EMT Sarah Khumalo, Lead James Sibanda", "user": "Michael Banda"},
            {"time": hm(103), "event": "Status changed to en_route", "user": "David Mutasa"},
            {"time": hm(96),  "event": "Status changed to on_scene", "user": "David Mutasa"},
            {"time": hm(78),  "event": "Status changed to transporting", "user": "David Mutasa"},
            {"time": hm(61),  "event": "Patient care report submitted", "user": "David Mutasa"},
            {"time": hm(61),  "event": "Incident completed", "user": "System"},
        ],
    },
    # INC009 — completed ~2 hrs ago — MEDIUM diabetic emergency
    # Driver: Farai Chikomo | EMT: Lead James Sibanda, EMT Lisa Makoni
    {
        "id": "INC009",
        "call_time_offset": 175,
        "status": "completed",
        "priority": "medium",
        "type": "Diabetic Emergency",
        "location_address": "67 Churchill Avenue, Harare",
        "location_lat": -17.8012,
        "location_lng": 31.0601,
        "patient_name": "Solomon Chirwa",
        "patient_age": 44,
        "patient_gender": "Male",
        "patient_membership": "Medcure",
        "description": "Hypoglycaemic episode. Patient semi-conscious. BGL 2.1 mmol/L on arrival.",
        "notes": "IV dextrose 50% administered. Patient recovered fully. Refused hospital transport. GP follow-up advised.",
        "caller_name": "Colleague at office",
        "caller_phone": "+263 77 223 4455",
        "assigned_ambulance_id": None,
        "crew": [],
        "timeline": [
            {"time": hm(175), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(174), "event": "Ambulance MARS-03 dispatched — Driver: Farai Chikomo, Lead James Sibanda, EMT Lisa Makoni", "user": "Michael Banda"},
            {"time": hm(167), "event": "Status changed to en_route", "user": "Farai Chikomo"},
            {"time": hm(161), "event": "Status changed to on_scene", "user": "Farai Chikomo"},
            {"time": hm(144), "event": "Patient care report submitted", "user": "Farai Chikomo"},
            {"time": hm(144), "event": "Incident completed", "user": "System"},
        ],
    },
    # INC010 — completed ~3 hrs ago — HIGH burns
    # Driver: Nomsa Dube | EMT: Paramedic John Ncube, EMT Sarah Khumalo
    {
        "id": "INC010",
        "call_time_offset": 230,
        "status": "completed",
        "priority": "high",
        "type": "Burns",
        "location_address": "15 Arcturus Road, Greendale, Harare",
        "location_lat": -17.8156,
        "location_lng": 31.1023,
        "patient_name": "Patience Zvobgo",
        "patient_age": 32,
        "patient_gender": "Female",
        "patient_membership": None,
        "description": "Kitchen fire. Estimated 25% BSA burns to arms and torso. Conscious and in severe pain.",
        "notes": "Morphine 5mg IV given en route. Transported to Harare Central Hospital burns unit.",
        "caller_name": "Neighbour",
        "caller_phone": "+263 71 334 5566",
        "assigned_ambulance_id": None,
        "crew": [],
        "timeline": [
            {"time": hm(230), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(229), "event": "Ambulance MARS-02 dispatched — Driver: Nomsa Dube, Paramedic John Ncube, EMT Sarah Khumalo", "user": "Michael Banda"},
            {"time": hm(222), "event": "Status changed to en_route", "user": "Nomsa Dube"},
            {"time": hm(215), "event": "Status changed to on_scene", "user": "Nomsa Dube"},
            {"time": hm(189), "event": "Status changed to transporting", "user": "Nomsa Dube"},
            {"time": hm(174), "event": "Patient care report submitted", "user": "Nomsa Dube"},
            {"time": hm(174), "event": "Incident completed", "user": "System"},
        ],
    },
    # INC011 — completed ~3.5 hrs ago — LOW fall/fracture
    # Driver: Takudzwa Moyo | EMT: EMT Lisa Makoni, Paramedic John Ncube
    {
        "id": "INC011",
        "call_time_offset": 255,
        "status": "completed",
        "priority": "low",
        "type": "Fall / Fracture",
        "location_address": "Eastlea Primary School, Harare",
        "location_lat": -17.8420,
        "location_lng": 31.0812,
        "patient_name": "Tino Mwale",
        "patient_age": 9,
        "patient_gender": "Male",
        "patient_membership": "PSMAS",
        "description": "Child fell from playground equipment. Suspected fractured wrist. Alert and crying.",
        "notes": "Wrist splinted on scene. Transported to Avenues Clinic with parent in attendance.",
        "caller_name": "School Headmaster",
        "caller_phone": "+263 24 481 2233",
        "assigned_ambulance_id": None,
        "crew": [],
        "timeline": [
            {"time": hm(255), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(254), "event": "Ambulance MARS-04 dispatched — Driver: Takudzwa Moyo, EMT Lisa Makoni, Paramedic John Ncube", "user": "Michael Banda"},
            {"time": hm(247), "event": "Status changed to en_route", "user": "Takudzwa Moyo"},
            {"time": hm(240), "event": "Status changed to on_scene", "user": "Takudzwa Moyo"},
            {"time": hm(224), "event": "Patient care report submitted", "user": "Takudzwa Moyo"},
            {"time": hm(224), "event": "Incident completed", "user": "System"},
        ],
    },
    # INC012 — completed ~4.5 hrs ago — MEDIUM seizure
    # Driver: Blessing Mutisi | EMT: Lead James Sibanda, EMT Sarah Khumalo
    {
        "id": "INC012",
        "call_time_offset": 278,
        "status": "completed",
        "priority": "medium",
        "type": "Seizure",
        "location_address": "Corner Julius Nyerere & Mazowe St, Harare",
        "location_lat": -17.8201,
        "location_lng": 31.0378,
        "patient_name": "Rudo Mapfumo",
        "patient_age": 19,
        "patient_gender": "Female",
        "patient_membership": "Cellmed",
        "description": "Witnessed tonic-clonic seizure on street. No known epilepsy history. Duration approx 3 mins.",
        "notes": "Post-ictal on crew arrival. No further seizures. Diazepam 5mg PR given. Transported to Avenues Clinic.",
        "caller_name": "Bystander",
        "caller_phone": "+263 77 556 6778",
        "assigned_ambulance_id": None,
        "crew": [],
        "timeline": [
            {"time": hm(278), "event": "Call received", "user": "Michael Banda"},
            {"time": hm(277), "event": "Ambulance MARS-06 dispatched — Driver: Blessing Mutisi, Lead James Sibanda, EMT Sarah Khumalo", "user": "Michael Banda"},
            {"time": hm(270), "event": "Status changed to en_route", "user": "Blessing Mutisi"},
            {"time": hm(263), "event": "Status changed to on_scene", "user": "Blessing Mutisi"},
            {"time": hm(248), "event": "Status changed to transporting", "user": "Blessing Mutisi"},
            {"time": hm(238), "event": "Patient care report submitted", "user": "Blessing Mutisi"},
            {"time": hm(238), "event": "Incident completed", "user": "System"},
        ],
    },
]

# Ambulance status updates for active incidents
AMBULANCE_UPDATES = {
    "AMB001": "on_scene",
    "AMB002": "transporting",
    "AMB003": "dispatched",
    "AMB004": "dispatched",
    "AMB005": "on_scene",
    "AMB006": "dispatched",
}


async def main():
    async with engine.begin() as conn:
        # Get next sequence value
        result = await conn.execute(text("SELECT last_value FROM incident_id_seq"))
        last_val = result.scalar_one()
        # Bump sequence past INC012 (seq=12)
        if last_val < 12:
            await conn.execute(text("SELECT setval('incident_id_seq', 12)"))
            print(f"  Bumped incident_id_seq to 12")

    async with AsyncSessionLocal() as session:
        # Remove old INC001 and any stale data
        await session.execute(text("DELETE FROM incidents WHERE id IN ('INC001','INC002','INC003','INC004','INC005','INC006','INC007','INC008','INC009','INC010','INC011','INC012')"))
        await session.commit()
        print("Cleared old incidents")

        # Insert active incidents
        for data in ACTIVE_INCIDENTS:
            inc = Incident(
                id=data["id"],
                status=data["status"],
                priority=data["priority"],
                type=data["type"],
                call_time=ts(data["call_time_offset"]),
                location_address=data["location_address"],
                location_lat=data["location_lat"],
                location_lng=data["location_lng"],
                patient_name=data["patient_name"],
                patient_age=data["patient_age"],
                patient_gender=data["patient_gender"],
                patient_membership=data.get("patient_membership"),
                description=data["description"],
                notes=data["notes"],
                caller_name=data["caller_name"],
                caller_phone=data["caller_phone"],
                assigned_ambulance_id=data["assigned_ambulance_id"],
                crew=data["crew"],
                timeline=data["timeline"],
                tenant_id="MARS-001",
                created_by="00000000-0000-0000-0000-000000000006",
            )
            session.add(inc)
            print(f"  Added active: {data['id']} — {data['type']} [{data['priority']}]")

        # Insert completed incidents
        for data in COMPLETED_INCIDENTS:
            inc = Incident(
                id=data["id"],
                status=data["status"],
                priority=data["priority"],
                type=data["type"],
                call_time=ts(data["call_time_offset"]),
                location_address=data["location_address"],
                location_lat=data["location_lat"],
                location_lng=data["location_lng"],
                patient_name=data["patient_name"],
                patient_age=data["patient_age"],
                patient_gender=data["patient_gender"],
                patient_membership=data.get("patient_membership"),
                description=data["description"],
                notes=data["notes"],
                caller_name=data["caller_name"],
                caller_phone=data["caller_phone"],
                assigned_ambulance_id=None,
                crew=[],
                timeline=data["timeline"],
                tenant_id="MARS-001",
                created_by="00000000-0000-0000-0000-000000000006",
            )
            session.add(inc)
            print(f"  Added completed: {data['id']} — {data['type']} [{data['priority']}]")

        await session.commit()

        # Update ambulance statuses
        from sqlalchemy import update
        from app.models.ambulance import Ambulance
        for amb_id, status in AMBULANCE_UPDATES.items():
            await session.execute(
                update(Ambulance).where(Ambulance.id == amb_id).values(status=status)
            )
            print(f"  Ambulance {amb_id} → {status}")
        await session.commit()

    print("\nDone. 6 active + 5 completed incidents loaded.")
    print("Driver David Mutasa assigned to INC002 (MARS-01, on_scene) and INC003 (MARS-02, transporting).")


if __name__ == "__main__":
    asyncio.run(main())
