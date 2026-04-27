from django.db import models
from apps.nodes.models import Node


class TrafficSnapshot(models.Model):
    """1-minute aggregated traffic stats per node, stored in MySQL."""
    node = models.ForeignKey(Node, on_delete=models.CASCADE, related_name="traffic_snapshots")
    total_requests = models.IntegerField(default=0)
    error_count = models.IntegerField(default=0)
    avg_response_time_ms = models.FloatField(default=0)
    unique_ips = models.IntegerField(default=0)
    bytes_transferred = models.BigIntegerField(default=0)
    recorded_at = models.DateTimeField()

    class Meta:
        db_table = "traffic_snapshots"
        ordering = ["-recorded_at"]
        indexes = [
            models.Index(fields=["node", "recorded_at"]),
        ]


class GeoAttackStat(models.Model):
    """Aggregated attack counts by country (refreshed hourly)."""
    country_code = models.CharField(max_length=2)
    country_name = models.CharField(max_length=100)
    attack_count = models.IntegerField(default=0)
    threat_types = models.JSONField(default=dict)  # {"sql_injection": 5, "xss": 3}
    last_updated = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "geo_attack_stats"
        unique_together = [["country_code"]]
        ordering = ["-attack_count"]
