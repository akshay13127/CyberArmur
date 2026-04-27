# apps/threats/urls.py
from django.urls import path
from .views import (
    ThreatEventListView, ThreatEventDetailView,
    threat_summary, threat_timeline,
    ThreatRuleListView, ThreatRuleDetailView,
)

urlpatterns = [
    path("",                ThreatEventListView.as_view(),   name="threat-list"),
    path("<int:pk>/",       ThreatEventDetailView.as_view(), name="threat-detail"),
    path("summary/",        threat_summary,                  name="threat-summary"),
    path("timeline/",       threat_timeline,                 name="threat-timeline"),
    path("rules/",          ThreatRuleListView.as_view(),    name="rule-list"),
    path("rules/<int:pk>/", ThreatRuleDetailView.as_view(),  name="rule-detail"),
]
