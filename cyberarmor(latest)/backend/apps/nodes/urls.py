# apps/nodes/urls.py
from django.urls import path
from .views import NodeListView, NodeDetailView, NodeCreateView

urlpatterns = [
    path("",          NodeListView.as_view(),   name="node-list"),
    path("create/",   NodeCreateView.as_view(), name="node-create"),
    path("<int:pk>/", NodeDetailView.as_view(), name="node-detail"),
]


# apps/logs/urls.py — saved separately below
