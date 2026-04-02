from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.response import Response
from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from django.utils import timezone

from apps.nodes.models import Node
from .mongo_client import ingest_log_entry, ingest_bulk_logs, query_logs


class NodeKeyAuthentication:
    """Authenticate requests using X-Node-Key header (for agents)."""
    def authenticate(self, request):
        api_key = request.META.get("HTTP_X_NODE_KEY")
        if not api_key:
            return None
        try:
            node = Node.objects.select_related("owner").get(api_key=api_key, is_active=True)
            # Update heartbeat
            node.last_seen = timezone.now()
            node.status = Node.Status.ONLINE
            node.save(update_fields=["last_seen", "status"])
            return (node.owner, api_key)
        except Node.DoesNotExist:
            return None


class LogIngestView(APIView):
    """
    POST /api/v1/logs/ingest/
    Single log entry ingestion from agent/agent script.
    Auth: X-Node-Key header
    """
    authentication_classes = [NodeKeyAuthentication]
    permission_classes = []

    def post(self, request):
        api_key = request.META.get("HTTP_X_NODE_KEY")
        if not api_key:
            return Response({"error": "Missing X-Node-Key header"}, status=401)

        try:
            Node.objects.get(api_key=api_key, is_active=True)
        except Node.DoesNotExist:
            return Response({"error": "Invalid node key"}, status=403)

        doc_id = ingest_log_entry(request.data, api_key)
        return Response({"id": doc_id, "status": "ingested"}, status=status.HTTP_201_CREATED)


class LogBulkIngestView(APIView):
    """
    POST /api/v1/logs/ingest/bulk/
    Bulk log ingestion (up to 1000 entries per request).
    """
    authentication_classes = [NodeKeyAuthentication]
    permission_classes = []

    def post(self, request):
        api_key = request.META.get("HTTP_X_NODE_KEY")
        if not api_key:
            return Response({"error": "Missing X-Node-Key header"}, status=401)

        entries = request.data.get("logs", [])
        if not isinstance(entries, list):
            return Response({"error": "Expected {logs: [...]} array"}, status=400)
        if len(entries) > 1000:
            return Response({"error": "Max 1000 entries per request"}, status=400)

        count = ingest_bulk_logs(entries, api_key)
        return Response({"ingested": count}, status=status.HTTP_201_CREATED)


class LogQueryView(APIView):
    """
    GET /api/v1/logs/query/
    Query raw logs with filters (for log viewer in dashboard).
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        params = request.query_params
        node_id = params.get("node_id")
        node_api_key = None

        if node_id:
            try:
                node = Node.objects.get(id=node_id)
                if not request.user.is_admin and node.owner != request.user:
                    return Response({"error": "Forbidden"}, status=403)
                node_api_key = node.api_key
            except Node.DoesNotExist:
                return Response({"error": "Node not found"}, status=404)

        logs = query_logs(
            node_api_key=node_api_key,
            source_ip=params.get("source_ip"),
            since=params.get("since"),
            until=params.get("until"),
            limit=int(params.get("limit", 100)),
            skip=int(params.get("skip", 0)),
        )
        return Response({"logs": logs, "count": len(logs)})


class NodeHeartbeatView(APIView):
    """
    POST /api/v1/nodes/heartbeat/
    Agent sends system metrics every 30s.
    """
    authentication_classes = [NodeKeyAuthentication]
    permission_classes = []

    def post(self, request):
        api_key = request.META.get("HTTP_X_NODE_KEY")
        if not api_key:
            return Response({"error": "Missing X-Node-Key"}, status=401)

        try:
            node = Node.objects.get(api_key=api_key)
        except Node.DoesNotExist:
            return Response({"error": "Invalid key"}, status=403)

        data = request.data
        node.cpu_usage = data.get("cpu_usage", node.cpu_usage)
        node.memory_usage = data.get("memory_usage", node.memory_usage)
        node.disk_usage = data.get("disk_usage", node.disk_usage)
        node.network_in_bytes = data.get("network_in_bytes", node.network_in_bytes)
        node.network_out_bytes = data.get("network_out_bytes", node.network_out_bytes)
        node.last_seen = timezone.now()
        node.status = Node.Status.ONLINE
        node.save()

        # Store heartbeat snapshot
        from apps.nodes.models import NodeHeartbeat
        NodeHeartbeat.objects.create(
            node=node,
            cpu_usage=data.get("cpu_usage", 0),
            memory_usage=data.get("memory_usage", 0),
            disk_usage=data.get("disk_usage", 0),
            network_in_bytes=data.get("network_in_bytes", 0),
            network_out_bytes=data.get("network_out_bytes", 0),
            active_connections=data.get("active_connections", 0),
        )
        return Response({"status": "ok"})
