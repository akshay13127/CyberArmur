from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),

    # API v1
    path("api/v1/auth/",      include("apps.accounts.urls")),
    path("api/v1/dashboard/", include("apps.dashboard.urls")),
    path("api/v1/threats/",   include("apps.threats.urls")),
    path("api/v1/alerts/",    include("apps.alerts.urls")),
    path("api/v1/nodes/",     include("apps.nodes.urls")),
    path("api/v1/logs/",      include("apps.logs.urls")),

    # API Schema
    path("api/schema/",       SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/",         SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
] + static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
