from django.db import models
from apps.accounts.models import User


class Node(models.Model):
    """Represents a monitored server or network node."""

    class Status(models.TextChoices):
        ONLINE = "online", "Online"
        OFFLINE = "offline", "Offline"
        WARNING = "warning", "Warning"
        CRITICAL = "critical", "Critical"
        UNKNOWN = "unknown", "Unknown"

    class NodeType(models.TextChoices):
        WEB_SERVER = "web_server", "Web Server"
        DATABASE = "database", "Database"
        API_GATEWAY = "api_gateway", "API Gateway"
        FIREWALL = "firewall", "Firewall"
        LOAD_BALANCER = "load_balancer", "Load Balancer"
        MICROSERVICE = "microservice", "Microservice"
        OTHER = "other", "Other"

    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="nodes")
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    ip_address = models.GenericIPAddressField()
    hostname = models.CharField(max_length=253, blank=True)
    node_type = models.CharField(max_length=30, choices=NodeType.choices, default=NodeType.WEB_SERVER)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.UNKNOWN)
    api_key = models.CharField(max_length=64, unique=True)  # Agent auth key
    location = models.CharField(max_length=200, blank=True)  # e.g. "us-east-1"
    tags = models.JSONField(default=list)
    is_active = models.BooleanField(default=True)
    last_seen = models.DateTimeField(null=True, blank=True)

    # Runtime metrics (updated by agent heartbeats)
    cpu_usage = models.FloatField(null=True, blank=True)
    memory_usage = models.FloatField(null=True, blank=True)
    disk_usage = models.FloatField(null=True, blank=True)
    network_in_bytes = models.BigIntegerField(default=0)
    network_out_bytes = models.BigIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "nodes"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.ip_address})"


class NodeHeartbeat(models.Model):
    """Agent heartbeat snapshots for trend analysis."""
    node = models.ForeignKey(Node, on_delete=models.CASCADE, related_name="heartbeats")
    cpu_usage = models.FloatField()
    memory_usage = models.FloatField()
    disk_usage = models.FloatField()
    network_in_bytes = models.BigIntegerField(default=0)
    network_out_bytes = models.BigIntegerField(default=0)
    active_connections = models.IntegerField(default=0)
    recorded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "node_heartbeats"
        ordering = ["-recorded_at"]
        indexes = [
            models.Index(fields=["node", "recorded_at"]),
        ]
