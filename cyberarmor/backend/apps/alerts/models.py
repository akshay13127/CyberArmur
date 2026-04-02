from django.db import models
from django.contrib.postgres.fields import ArrayField
from apps.accounts.models import User


class AlertLog(models.Model):
    """Records every alert dispatched by the system."""

    class AlertType(models.TextChoices):
        EMAIL = "email", "Email"
        WEBHOOK = "webhook", "Webhook"
        SLACK = "slack", "Slack"
        SMS = "sms", "SMS"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SENT = "sent", "Sent"
        FAILED = "failed", "Failed"

    threat = models.ForeignKey(
        "threats.ThreatEvent", on_delete=models.CASCADE, related_name="alert_logs"
    )
    alert_type = models.CharField(max_length=20, choices=AlertType.choices)
    recipients = models.JSONField(default=list)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    error_message = models.TextField(blank=True)
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "alert_logs"
        ordering = ["-sent_at"]


class AlertRule(models.Model):
    """User-configurable alert rules."""

    class Condition(models.TextChoices):
        SEVERITY_GTE = "severity_gte", "Severity ≥"
        THREAT_TYPE = "threat_type", "Threat Type Is"
        RATE = "rate", "Attack Rate Exceeds"
        NODE = "node", "From Specific Node"

    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="alert_rules")
    name = models.CharField(max_length=200)
    condition = models.CharField(max_length=30, choices=Condition.choices)
    condition_value = models.CharField(max_length=200)
    alert_type = models.CharField(max_length=20, choices=AlertLog.AlertType.choices, default="email")
    recipients = models.JSONField(default=list)  # email list or webhook URLs
    is_active = models.BooleanField(default=True)
    cooldown_minutes = models.IntegerField(default=15)  # minimum minutes between alerts
    last_triggered = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "alert_rules"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.owner.email})"
