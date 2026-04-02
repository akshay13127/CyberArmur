from rest_framework import serializers, generics, permissions
from .models import AlertLog, AlertRule


class AlertLogSerializer(serializers.ModelSerializer):
    threat_type = serializers.CharField(source="threat.get_threat_type_display", read_only=True)
    threat_severity = serializers.CharField(source="threat.severity", read_only=True)
    source_ip = serializers.CharField(source="threat.source_ip", read_only=True)

    class Meta:
        model = AlertLog
        fields = [
            "id", "alert_type", "recipients", "status",
            "error_message", "sent_at",
            "threat_type", "threat_severity", "source_ip",
        ]


class AlertRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AlertRule
        fields = [
            "id", "name", "condition", "condition_value",
            "alert_type", "recipients", "is_active",
            "cooldown_minutes", "last_triggered", "created_at",
        ]
        read_only_fields = ["id", "last_triggered", "created_at"]


class AlertLogListView(generics.ListAPIView):
    serializer_class = AlertLogSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = AlertLog.objects.select_related("threat")
        if not self.request.user.is_admin:
            qs = qs.filter(threat__node__owner=self.request.user)
        return qs.order_by("-sent_at")[:200]


class AlertRuleListView(generics.ListCreateAPIView):
    serializer_class = AlertRuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return AlertRule.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class AlertRuleDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AlertRuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return AlertRule.objects.filter(owner=self.request.user)
