from django.db import models


class MarsUser(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=128)
    display_name = models.CharField(max_length=255, blank=True, null=True)
    role = models.CharField(max_length=32, default="officer")
    signature = models.TextField(blank=True, null=True)
    avatar = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField()

    class Meta:
        db_table = "mars_users"


class Claim(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    claim_number = models.CharField(max_length=64, unique=True, blank=True, null=True)
    call_sheet_number = models.CharField(max_length=64, blank=True, null=True)
    incident_id = models.CharField(max_length=64, blank=True, null=True)
    patient_number = models.IntegerField(default=1)
    location = models.TextField(blank=True, null=True)
    caller_info = models.TextField(blank=True, null=True)
    procedures = models.JSONField(default=list)
    medications = models.JSONField(default=list)
    equipment_used = models.JSONField(default=list)
    member_id = models.CharField(max_length=32, blank=True, null=True)
    medical_aid_number = models.CharField(max_length=64, blank=True, null=True)
    medical_aid_suffix = models.CharField(max_length=32, blank=True, null=True)
    patient_name = models.CharField(max_length=255, blank=True, null=True)
    treatment_date = models.CharField(max_length=32, blank=True, null=True)
    diagnostic_codes = models.JSONField(default=list)
    distance_km = models.FloatField(default=0)
    total_amount = models.FloatField(default=0)
    status = models.CharField(max_length=32, default="Pending")
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()
    claims_officer_id = models.CharField(max_length=32, blank=True, null=True)
    claims_officer_email = models.CharField(max_length=255, blank=True, null=True)
    claims_officer_name = models.CharField(max_length=255, blank=True, null=True)
    signature = models.TextField(blank=True, null=True)
    digital_stamp = models.JSONField(blank=True, null=True)
    history = models.JSONField(default=list)

    class Meta:
        db_table = "mars_claims"
        constraints = [
            models.UniqueConstraint(
                fields=["incident_id", "patient_number"],
                condition=models.Q(incident_id__isnull=False),
                name="uq_claims_incident_patient",
            ),
        ]


class Member(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    first_name = models.CharField(max_length=128, blank=True, null=True)
    last_name = models.CharField(max_length=128, blank=True, null=True)
    phone = models.CharField(max_length=64, blank=True, null=True)
    medical_aid_name = models.CharField(max_length=255, blank=True, null=True)
    medical_aid_package = models.CharField(max_length=255, blank=True, null=True)
    medical_aid_number = models.CharField(max_length=64, blank=True, null=True)
    medical_aid_suffix = models.CharField(max_length=32, blank=True, null=True)
    status = models.CharField(max_length=32, blank=True, null=True)

    class Meta:
        db_table = "mars_members"


class Notification(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    call_sheet_number = models.CharField(max_length=64, blank=True, null=True)
    incident_id = models.CharField(max_length=64, blank=True, null=True)
    patient_name = models.CharField(max_length=255, blank=True, null=True)
    source_module = models.CharField(max_length=64, blank=True, null=True)
    status = models.CharField(max_length=32, default="new")
    timestamp = models.DateTimeField()

    class Meta:
        db_table = "mars_notifications"


class Setting(models.Model):
    key = models.CharField(max_length=64, primary_key=True)
    value = models.TextField()

    class Meta:
        db_table = "mars_settings"


class Tariff(models.Model):
    code = models.CharField(max_length=32, primary_key=True)
    description = models.TextField(blank=True, null=True)
    base_rate = models.FloatField(default=0)
    per_km_rate = models.FloatField(default=0)

    class Meta:
        db_table = "mars_tariffs"


class AuditLog(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    action = models.CharField(max_length=255, blank=True, null=True)
    timestamp = models.DateTimeField()
    user_id = models.CharField(max_length=32, blank=True, null=True)
    user_email = models.CharField(max_length=255, blank=True, null=True)
    user_name = models.CharField(max_length=255, blank=True, null=True)
    details = models.JSONField(default=dict)

    class Meta:
        db_table = "mars_audit_logs"


class WebhookEvent(models.Model):
    """Inbound MARS EMS webhook deduplication and audit store."""

    event_id = models.UUIDField(primary_key=True)
    event_type = models.CharField(max_length=50)
    ticket_id = models.CharField(max_length=64, db_index=True)
    tenant_id = models.CharField(max_length=50, blank=True, null=True)
    payload = models.JSONField()
    processed_at = models.DateTimeField()

    class Meta:
        db_table = "mars_webhook_events"
