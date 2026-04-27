from rest_framework import serializers
from .models import ThreatEvent, ThreatRule


class ThreatEventSerializer(serializers.ModelSerializer):
    node_name = serializers.CharField(source="node.name", read_only=True)
    node_ip = serializers.CharField(source="node.ip_address", read_only=True)
    threat_type_display = serializers.CharField(source="get_threat_type_display", read_only=True)

    class Meta:
        model = ThreatEvent
        fields = [
            "id", "threat_type", "threat_type_display", "severity", "status",
            "source_ip", "source_country", "source_city",
            "target_url", "request_method", "user_agent",
            "confidence_score", "description",
            "mitre_attack_technique", "recommended_action",
            "node_name", "node_ip",
            "detected_at", "created_at",
        ]


class ThreatEventDetailSerializer(ThreatEventSerializer):
    assigned_to_email = serializers.EmailField(source="assigned_to.email", read_only=True)

    class Meta(ThreatEventSerializer.Meta):
        fields = ThreatEventSerializer.Meta.fields + [
            "payload", "mongo_log_id", "es_doc_id",
            "assigned_to_email", "notes", "resolved_at",
        ]


class ThreatRuleSerializer(serializers.ModelSerializer):
    created_by_email = serializers.EmailField(source="created_by.email", read_only=True)

    class Meta:
        model = ThreatRule
        fields = [
            "id", "name", "description", "rule_type", "threat_type",
            "severity", "pattern", "is_active", "is_builtin",
            "created_by_email", "created_at",
        ]
        read_only_fields = ["id", "is_builtin", "created_by_email", "created_at"]
