from django.db.models import Sum, Avg, Count, Q
from django.utils import timezone
from datetime import timedelta
from rest_framework.decorators import api_view, permission_classes
from rest_framework import permissions
from rest_framework.response import Response

from apps.threats.models import ThreatEvent
from apps.nodes.models import Node
from apps.alerts.models import AlertLog
from .models import TrafficSnapshot, GeoAttackStat


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def dashboard_summary(request):
    """Top-level dashboard KPIs."""
    user = request.user
    now = timezone.now()
    last_24h = now - timedelta(hours=24)
    last_1h = now - timedelta(hours=1)

    # Node scope
    node_qs = Node.objects.filter(is_active=True)
    if not user.is_admin:
        node_qs = node_qs.filter(owner=user)

    threat_qs = ThreatEvent.objects.all()
    if not user.is_admin:
        threat_qs = threat_qs.filter(node__owner=user)

    traffic_qs = TrafficSnapshot.objects.filter(
        node__in=node_qs, recorded_at__gte=last_1h
    )

    return Response({
        "nodes": {
            "total": node_qs.count(),
            "online": node_qs.filter(status="online").count(),
            "offline": node_qs.filter(status="offline").count(),
            "warning": node_qs.filter(status="warning").count(),
            "critical": node_qs.filter(status="critical").count(),
        },
        "threats": {
            "total_24h": threat_qs.filter(detected_at__gte=last_24h).count(),
            "open": threat_qs.filter(status="open").count(),
            "critical_open": threat_qs.filter(
                status="open", severity="critical"
            ).count(),
            "resolved_24h": threat_qs.filter(
                detected_at__gte=last_24h, status__in=["mitigated", "closed"]
            ).count(),
        },
        "traffic": {
            "requests_1h": traffic_qs.aggregate(t=Sum("total_requests"))["t"] or 0,
            "errors_1h": traffic_qs.aggregate(t=Sum("error_count"))["t"] or 0,
            "avg_response_ms": round(
                traffic_qs.aggregate(t=Avg("avg_response_time_ms"))["t"] or 0, 2
            ),
            "unique_ips_1h": traffic_qs.aggregate(t=Sum("unique_ips"))["t"] or 0,
        },
        "alerts": {
            "sent_24h": AlertLog.objects.filter(sent_at__gte=last_24h).count(),
            "failed_24h": AlertLog.objects.filter(
                sent_at__gte=last_24h, status="failed"
            ).count(),
        },
    })


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def traffic_chart_data(request):
    """Traffic trend — last N hours grouped by minute."""
    user = request.user
    hours = int(request.query_params.get("hours", 24))
    node_id = request.query_params.get("node_id")

    now = timezone.now()
    since = now - timedelta(hours=hours)

    node_qs = Node.objects.filter(is_active=True)
    if not user.is_admin:
        node_qs = node_qs.filter(owner=user)
    if node_id:
        node_qs = node_qs.filter(id=node_id)

    from django.db.models.functions import TruncMinute
    data = (
        TrafficSnapshot.objects
        .filter(node__in=node_qs, recorded_at__gte=since)
        .annotate(minute=TruncMinute("recorded_at"))
        .values("minute")
        .annotate(
            requests=Sum("total_requests"),
            errors=Sum("error_count"),
            avg_ms=Avg("avg_response_time_ms"),
        )
        .order_by("minute")
    )
    return Response(list(data))


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def geo_attack_data(request):
    """Geographic distribution of attacks for map widget."""
    return Response(
        list(GeoAttackStat.objects.values(
            "country_code", "country_name", "attack_count", "threat_types"
        ).order_by("-attack_count")[:50])
    )


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def node_status_list(request):
    """All nodes with latest metrics for the nodes panel."""
    user = request.user
    qs = Node.objects.filter(is_active=True).order_by("status", "name")
    if not user.is_admin:
        qs = qs.filter(owner=user)

    data = qs.values(
        "id", "name", "ip_address", "node_type", "status", "location",
        "cpu_usage", "memory_usage", "disk_usage",
        "network_in_bytes", "network_out_bytes", "last_seen",
    )
    return Response(list(data))
