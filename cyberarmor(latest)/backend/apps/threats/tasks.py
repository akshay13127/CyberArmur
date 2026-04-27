"""
CyberArmor Celery Tasks
- Threat detection pipeline
- Email alert dispatch
- Log aggregation & cleanup
- Node health checks
"""

import logging
from datetime import timedelta
from celery import shared_task
from django.db.models import Q
from django.utils import timezone
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.conf import settings

logger = logging.getLogger("cyberarmor")


# ── THREAT DETECTION ─────────────────────────────────────────────────

@shared_task(
    name="apps.threats.tasks.run_threat_detection",
    queue="threats",
    bind=True,
    max_retries=3,
    default_retry_delay=10,
)
def run_threat_detection(self):
    """
    Periodic task: pull unprocessed logs from MongoDB,
    run detection engine, persist threats to MySQL, index in ES.
    """
    try:
        from apps.logs.mongo_client import get_mongo_client
        from apps.threats.models import ThreatEvent, ThreatDetectionEngine
        from apps.nodes.models import Node

        client = get_mongo_client()
        db = client[settings.MONGODB_SETTINGS["db"]]
        logs_col = db["raw_logs"]

        # Fetch unprocessed logs (last 60 seconds)
        since = timezone.now() - timedelta(seconds=60)
        unprocessed = list(
            logs_col.find({"processed": False, "timestamp": {"$gte": since}})
            .limit(500)
        )

        threats_created = 0
        for log_entry in unprocessed:
            detected = ThreatDetectionEngine.analyze_request(log_entry)
            for threat_data in detected:
                node = None
                if log_entry.get("node_api_key"):
                    try:
                        node = Node.objects.get(api_key=log_entry["node_api_key"])
                    except Node.DoesNotExist:
                        pass

                threat = ThreatEvent.objects.create(
                    node=node,
                    source_ip=log_entry.get("remote_addr", ""),
                    target_url=log_entry.get("request_uri", ""),
                    request_method=log_entry.get("method", ""),
                    user_agent=log_entry.get("user_agent", "")[:500],
                    payload=str(log_entry.get("body", ""))[:1000],
                    mongo_log_id=str(log_entry.get("_id", "")),
                    **threat_data,
                )
                threats_created += 1

                # Queue alert if severity is high/critical
                if threat.severity in ["high", "critical"]:
                    send_threat_alert.delay(threat.id)

            # Mark as processed
            logs_col.update_one(
                {"_id": log_entry["_id"]},
                {"$set": {"processed": True}}
            )

        logger.info(f"Threat detection: processed {len(unprocessed)} logs, created {threats_created} threats.")
        return {"processed": len(unprocessed), "threats": threats_created}

    except Exception as exc:
        logger.error(f"Threat detection failed: {exc}")
        raise self.retry(exc=exc)


# ── ALERTS ───────────────────────────────────────────────────────────

@shared_task(
    name="apps.alerts.tasks.send_threat_alert",
    queue="alerts",
    bind=True,
    max_retries=3,
    default_retry_delay=30,
)
def send_threat_alert(self, threat_id: int):
    """Send email alert for a specific threat."""
    try:
        from apps.threats.models import ThreatEvent
        from apps.alerts.models import AlertLog
        from apps.accounts.models import User

        threat = ThreatEvent.objects.select_related("node").get(id=threat_id)

        # Find users to notify
        recipients = User.objects.filter(
            receive_email_alerts=True,
            alert_severity_threshold__in=_get_threshold_levels(threat.severity),
        )

        if threat.node:
            recipients = recipients.filter(
                Q(is_superuser=True) | Q(nodes=threat.node)
            ).distinct()

        emails = list(recipients.values_list("email", flat=True))
        if not emails:
            return {"sent": 0}

        subject = f"[CyberArmor] {threat.severity.upper()} Alert: {threat.get_threat_type_display()}"
        body = render_to_string("alerts/threat_alert_email.html", {
            "threat": threat,
            "node": threat.node,
        })

        send_mail(
            subject=subject,
            message=f"Threat detected: {threat.description}\nSource IP: {threat.source_ip}",
            html_message=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=emails,
            fail_silently=False,
        )

        # Log the alert
        AlertLog.objects.create(
            threat=threat,
            alert_type="email",
            recipients=emails,
            status="sent",
        )

        logger.info(f"Alert sent for threat {threat_id} to {len(emails)} recipients.")
        return {"sent": len(emails)}

    except Exception as exc:
        logger.error(f"Alert send failed for threat {threat_id}: {exc}")
        raise self.retry(exc=exc)


@shared_task(
    name="apps.alerts.tasks.send_daily_security_report",
    queue="alerts",
)
def send_daily_security_report():
    """Send daily digest report to all admins."""
    from apps.threats.models import ThreatEvent
    from apps.accounts.models import User

    now = timezone.now()
    yesterday = now - timedelta(days=1)

    threats = ThreatEvent.objects.filter(detected_at__gte=yesterday)
    admins = User.objects.filter(role="admin", receive_email_alerts=True)

    if not admins.exists():
        return {"sent": 0}

    stats = {
        "total": threats.count(),
        "critical": threats.filter(severity="critical").count(),
        "high": threats.filter(severity="high").count(),
        "open": threats.filter(status="open").count(),
        "period": f"{yesterday.strftime('%Y-%m-%d')} to {now.strftime('%Y-%m-%d')}",
    }

    emails = list(admins.values_list("email", flat=True))
    send_mail(
        subject=f"[CyberArmor] Daily Security Report - {now.strftime('%Y-%m-%d')}",
        message=f"Daily report: {stats['total']} threats detected.",
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=emails,
        fail_silently=True,
    )
    return {"sent": len(emails), "stats": stats}


# ── LOG PROCESSING ───────────────────────────────────────────────────

@shared_task(
    name="apps.logs.tasks.aggregate_traffic_stats",
    queue="logs",
)
def aggregate_traffic_stats():
    """Aggregate traffic stats from raw MongoDB logs into MySQL for dashboards."""
    try:
        from apps.logs.mongo_client import get_mongo_client
        from apps.dashboard.models import TrafficSnapshot
        from apps.nodes.models import Node

        client = get_mongo_client()
        db = client[settings.MONGODB_SETTINGS["db"]]
        logs_col = db["raw_logs"]

        now = timezone.now()
        one_minute_ago = now - timedelta(minutes=1)

        # Aggregate per node
        pipeline = [
            {"$match": {"timestamp": {"$gte": one_minute_ago}}},
            {"$group": {
                "_id": "$node_api_key",
                "total_requests": {"$sum": 1},
                "error_count": {"$sum": {"$cond": [{"$gte": ["$status_code", 400]}, 1, 0]}},
                "avg_response_time": {"$avg": "$response_time_ms"},
                "unique_ips": {"$addToSet": "$remote_addr"},
            }},
        ]

        results = list(logs_col.aggregate(pipeline))
        for result in results:
            try:
                node = Node.objects.get(api_key=result["_id"])
                TrafficSnapshot.objects.create(
                    node=node,
                    total_requests=result["total_requests"],
                    error_count=result["error_count"],
                    avg_response_time_ms=result.get("avg_response_time", 0),
                    unique_ips=len(result.get("unique_ips", [])),
                    recorded_at=now,
                )
            except Node.DoesNotExist:
                pass

        logger.info(f"Traffic aggregation: {len(results)} nodes processed.")
    except Exception as exc:
        logger.error(f"Traffic aggregation failed: {exc}")


@shared_task(
    name="apps.logs.tasks.cleanup_old_logs",
    queue="logs",
)
def cleanup_old_logs():
    """Remove logs older than retention period from MongoDB."""
    from apps.logs.mongo_client import get_mongo_client

    retention_days = settings.CYBERARMOR["LOG_RETENTION_DAYS"]
    cutoff = timezone.now() - timedelta(days=retention_days)

    client = get_mongo_client()
    db = client[settings.MONGODB_SETTINGS["db"]]
    result = db["raw_logs"].delete_many({"timestamp": {"$lt": cutoff}})
    logger.info(f"Cleanup: deleted {result.deleted_count} logs older than {retention_days} days.")
    return {"deleted": result.deleted_count}


# ── NODE HEALTH ──────────────────────────────────────────────────────

@shared_task(
    name="apps.nodes.tasks.check_node_health",
    queue="logs",
)
def check_node_health():
    """Mark nodes as offline if no heartbeat received in 5 minutes."""
    from apps.nodes.models import Node

    threshold = timezone.now() - timedelta(minutes=5)
    offline_nodes = Node.objects.filter(
        is_active=True,
        last_seen__lt=threshold,
        status__in=["online", "warning"],
    )

    count = offline_nodes.update(status=Node.Status.OFFLINE)
    if count:
        logger.warning(f"Node health: {count} nodes marked as offline.")
    return {"offline_marked": count}


# ── HELPERS ──────────────────────────────────────────────────────────

def _get_threshold_levels(severity: str) -> list:
    """Return severity levels >= given level."""
    levels = ["info", "low", "medium", "high", "critical"]
    idx = levels.index(severity) if severity in levels else 0
    return levels[idx:]
