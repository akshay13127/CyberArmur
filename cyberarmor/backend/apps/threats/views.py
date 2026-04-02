from django.db.models import Count, Q
from django.utils import timezone
from datetime import timedelta
from rest_framework import generics, status, permissions, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, OpenApiParameter

from .models import ThreatEvent, ThreatRule
from .serializers import ThreatEventSerializer, ThreatEventDetailSerializer, ThreatRuleSerializer


class ThreatEventListView(generics.ListAPIView):
    serializer_class = ThreatEventSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["threat_type", "severity", "status", "node"]
    search_fields = ["source_ip", "target_url", "description"]
    ordering_fields = ["detected_at", "severity", "confidence_score"]
    ordering = ["-detected_at"]

    def get_queryset(self):
        user = self.request.user
        qs = ThreatEvent.objects.select_related("node", "assigned_to")
        if not user.is_admin:
            qs = qs.filter(node__owner=user)

        # Date range filter
        since = self.request.query_params.get("since")
        until = self.request.query_params.get("until")
        if since:
            qs = qs.filter(detected_at__gte=since)
        if until:
            qs = qs.filter(detected_at__lte=until)
        return qs


class ThreatEventDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ThreatEventDetailSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_admin:
            return ThreatEvent.objects.all()
        return ThreatEvent.objects.filter(node__owner=user)


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def threat_summary(request):
    """Aggregated threat statistics for dashboard."""
    user = request.user
    now = timezone.now()
    last_24h = now - timedelta(hours=24)
    last_7d = now - timedelta(days=7)

    base_qs = ThreatEvent.objects.all()
    if not user.is_admin:
        base_qs = base_qs.filter(node__owner=user)

    summary = {
        "total_threats": base_qs.count(),
        "threats_24h": base_qs.filter(detected_at__gte=last_24h).count(),
        "threats_7d": base_qs.filter(detected_at__gte=last_7d).count(),
        "open_threats": base_qs.filter(status=ThreatEvent.Status.OPEN).count(),
        "critical_threats": base_qs.filter(severity=ThreatEvent.Severity.CRITICAL, status=ThreatEvent.Status.OPEN).count(),
        "by_severity": list(
            base_qs.values("severity").annotate(count=Count("id")).order_by("severity")
        ),
        "by_type": list(
            base_qs.filter(detected_at__gte=last_7d)
            .values("threat_type").annotate(count=Count("id"))
            .order_by("-count")[:10]
        ),
        "top_source_ips": list(
            base_qs.filter(detected_at__gte=last_7d)
            .values("source_ip").annotate(count=Count("id"))
            .order_by("-count")[:10]
        ),
    }
    return Response(summary)


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def threat_timeline(request):
    """Threat count grouped by hour for the past 24 hours."""
    from django.db.models.functions import TruncHour
    user = request.user
    now = timezone.now()
    last_24h = now - timedelta(hours=24)

    qs = ThreatEvent.objects.filter(detected_at__gte=last_24h)
    if not user.is_admin:
        qs = qs.filter(node__owner=user)

    data = (
        qs.annotate(hour=TruncHour("detected_at"))
        .values("hour")
        .annotate(count=Count("id"))
        .order_by("hour")
    )
    return Response(list(data))


class ThreatRuleListView(generics.ListCreateAPIView):
    serializer_class = ThreatRuleSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = ThreatRule.objects.filter(is_active=True).order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class ThreatRuleDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ThreatRuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.is_admin:
            return ThreatRule.objects.all()
        return ThreatRule.objects.filter(created_by=self.request.user)
