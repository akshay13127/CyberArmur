from django.urls import re_path
from apps.dashboard.consumers import ThreatConsumer

websocket_urlpatterns = [
    re_path(r"^ws/threats/$", ThreatConsumer.as_asgi()),
]
