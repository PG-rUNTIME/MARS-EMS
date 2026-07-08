# Generated migration for dispatcher module integration

from django.db import migrations, models
from django.db.models import Q


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="claim",
            name="patient_number",
            field=models.IntegerField(default=1),
        ),
        migrations.CreateModel(
            name="WebhookEvent",
            fields=[
                ("event_id", models.UUIDField(primary_key=True, serialize=False)),
                ("event_type", models.CharField(max_length=50)),
                ("ticket_id", models.CharField(db_index=True, max_length=64)),
                ("tenant_id", models.CharField(blank=True, max_length=50, null=True)),
                ("payload", models.JSONField()),
                ("processed_at", models.DateTimeField()),
            ],
            options={
                "db_table": "mars_webhook_events",
            },
        ),
        migrations.AddConstraint(
            model_name="claim",
            constraint=models.UniqueConstraint(
                condition=Q(incident_id__isnull=False),
                fields=("incident_id", "patient_number"),
                name="uq_claims_incident_patient",
            ),
        ),
    ]
