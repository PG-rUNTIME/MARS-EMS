import json
import random
import string

import bcrypt
from django.core.management.base import BaseCommand
from django.utils import timezone

from api.models import MarsUser, Setting, Tariff


def _short_id():
    return "".join(random.choices(string.ascii_lowercase + string.digits, k=9))


class Command(BaseCommand):
    help = "Seed default settings, tariffs, and admin users (matches legacy Node server)"

    def handle(self, *args, **options):
        default_settings = [
            {
                "key": "org_profile",
                "value": json.dumps(
                    {
                        "name": "MARS Zimbabwe",
                        "logo": "",
                        "station": "Harare Central",
                        "address": "123 Samora Machel Ave",
                        "phone": "+263 242 771111",
                    }
                ),
            },
            {
                "key": "integration",
                "value": json.dumps(
                    {
                        "health263_api_key": "h263_mock_key",
                        "dispatch_url": "https://dispatch.mars.co.zw",
                        "inventory_url": "https://inventory.mars.co.zw",
                    }
                ),
            },
            {"key": "stamp", "value": json.dumps({"text": "DIGITALLY STAMPED", "color": "#ef4444"})},
        ]
        for s in default_settings:
            Setting.objects.get_or_create(key=s["key"], defaults={"value": s["value"]})

        tariffs = [
            ("H33", "Emergency Call-out (Day)", 30, 5),
            ("H34", "Emergency Call-out (Night)", 45, 7.5),
            ("H35", "Advanced Life Support", 100, 10),
            ("H36", "Basic Life Support", 50, 5),
            ("H37", "Oxygen Administration", 25, 0),
            ("H38", "IV Fluid Administration", 40, 0),
            ("H39", "Cardiac Monitoring", 60, 0),
        ]
        for code, desc, base, per_km in tariffs:
            Tariff.objects.get_or_create(
                code=code,
                defaults={"description": desc, "base_rate": base, "per_km_rate": per_km},
            )

        admin_emails = [
            "admin@mars.co.zw",
            "cuthbertmuseng@gmail.com",
            "cuthbert.musengi@reseller.liquidc2.com",
        ]
        hashed = bcrypt.hashpw(b"admin123", bcrypt.gensalt(rounds=10)).decode("utf-8")
        for email in admin_emails:
            u, created = MarsUser.objects.get_or_create(
                email=email,
                defaults={
                    "id": _short_id(),
                    "password": hashed,
                    "display_name": "System Admin",
                    "role": "admin",
                    "created_at": timezone.now(),
                },
            )
            if not created and u.role != "admin":
                u.role = "admin"
                u.save(update_fields=["role"])
                self.stdout.write(self.style.WARNING(f"Promoted to admin: {email}"))
            elif created:
                self.stdout.write(self.style.SUCCESS(f"Seeded admin: {email}"))

        self.stdout.write(self.style.SUCCESS("Seed complete."))
