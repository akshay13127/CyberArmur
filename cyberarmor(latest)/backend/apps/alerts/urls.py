# apps/alerts/urls.py
from django.urls import path
from .views import AlertLogListView, AlertRuleListView, AlertRuleDetailView

urlpatterns = [
    path("",              AlertLogListView.as_view(),    name="alert-list"),
    path("rules/",        AlertRuleListView.as_view(),   name="alert-rule-list"),
    path("rules/<int:pk>/", AlertRuleDetailView.as_view(), name="alert-rule-detail"),
]
