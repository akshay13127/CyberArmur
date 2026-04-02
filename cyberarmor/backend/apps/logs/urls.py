from django.urls import path
from .views import LogIngestView, LogBulkIngestView, LogQueryView, NodeHeartbeatView

urlpatterns = [
    path("ingest/",         LogIngestView.as_view(),      name="log-ingest"),
    path("ingest/bulk/",    LogBulkIngestView.as_view(),  name="log-bulk-ingest"),
    path("query/",          LogQueryView.as_view(),        name="log-query"),
    path("heartbeat/",      NodeHeartbeatView.as_view(),  name="node-heartbeat"),
]
