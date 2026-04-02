import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
import apps.dashboard.routing as dashboard_routing
import apps.threats.routing as threats_routing
import apps.alerts.routing as alerts_routing

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "cyberarmor.settings")

django_asgi_app = get_asgi_application()

application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": AuthMiddlewareStack(
        URLRouter(
            dashboard_routing.websocket_urlpatterns +
            threats_routing.websocket_urlpatterns +
            alerts_routing.websocket_urlpatterns
        )
    ),
})
