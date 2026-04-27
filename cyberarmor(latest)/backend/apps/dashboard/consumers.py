"""
WebSocket Consumers
- DashboardConsumer  → /ws/dashboard/  → live traffic + node metrics
- ThreatConsumer     → /ws/threats/    → live threat detections
- AlertConsumer      → /ws/alerts/     → live alert notifications
"""

import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone

logger = logging.getLogger("cyberarmor")


class DashboardConsumer(AsyncWebsocketConsumer):
    GROUP_NAME = "dashboard"

    async def connect(self):
        user = self.scope.get("user")
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return
        await self.channel_layer.group_add(self.GROUP_NAME, self.channel_name)
        await self.accept()
        # Send initial snapshot
        snapshot = await self.get_dashboard_snapshot()
        await self.send(text_data=json.dumps({"type": "snapshot", "data": snapshot}))

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.GROUP_NAME, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        if data.get("type") == "ping":
            await self.send(text_data=json.dumps({"type": "pong"}))

    # Handler for group messages broadcast by Celery tasks
    async def dashboard_update(self, event):
        await self.send(text_data=json.dumps({
            "type": "update",
            "data": event["data"],
            "timestamp": timezone.now().isoformat(),
        }))

    @database_sync_to_async
    def get_dashboard_snapshot(self):
        from apps.threats.models import ThreatEvent
        from apps.nodes.models import Node
        now = timezone.now()
        return {
            "active_threats": ThreatEvent.objects.filter(status="open").count(),
            "nodes_online": Node.objects.filter(status="online").count(),
            "nodes_total": Node.objects.filter(is_active=True).count(),
        }


class ThreatConsumer(AsyncWebsocketConsumer):
    GROUP_NAME = "threats"

    async def connect(self):
        user = self.scope.get("user")
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return
        await self.channel_layer.group_add(self.GROUP_NAME, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.GROUP_NAME, self.channel_name)

    async def receive(self, text_data):
        pass  # read-only stream

    async def threat_detected(self, event):
        """Receives broadcast when a new threat is detected."""
        await self.send(text_data=json.dumps({
            "type": "threat",
            "data": event["data"],
        }))


class AlertConsumer(AsyncWebsocketConsumer):
    GROUP_NAME = "alerts"

    async def connect(self):
        user = self.scope.get("user")
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return
        # Each user gets their own group for targeted alerts
        self.user_group = f"alerts_user_{user.id}"
        await self.channel_layer.group_add(self.GROUP_NAME, self.channel_name)
        await self.channel_layer.group_add(self.user_group, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.GROUP_NAME, self.channel_name)
        await self.channel_layer.group_discard(self.user_group, self.channel_name)

    async def alert_notification(self, event):
        await self.send(text_data=json.dumps({
            "type": "alert",
            "data": event["data"],
        }))
