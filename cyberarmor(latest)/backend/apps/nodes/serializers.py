# apps/nodes/serializers.py
from rest_framework import serializers
from .models import Node, NodeHeartbeat


class NodeSerializer(serializers.ModelSerializer):
    owner_email = serializers.EmailField(source="owner.email", read_only=True)
    threat_count = serializers.SerializerMethodField()

    class Meta:
        model = Node
        fields = [
            "id", "name", "description", "ip_address", "hostname",
            "node_type", "status", "api_key", "location", "tags",
            "cpu_usage", "memory_usage", "disk_usage",
            "network_in_bytes", "network_out_bytes",
            "last_seen", "owner_email", "threat_count",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "api_key", "status", "last_seen", "created_at", "updated_at"]

    def get_threat_count(self, obj):
        return obj.threats.filter(status="open").count()


class NodeCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Node
        fields = ["name", "description", "ip_address", "hostname",
                  "node_type", "location", "tags"]


class NodeHeartbeatSerializer(serializers.ModelSerializer):
    class Meta:
        model = NodeHeartbeat
        fields = ["cpu_usage", "memory_usage", "disk_usage",
                  "network_in_bytes", "network_out_bytes",
                  "active_connections", "recorded_at"]
