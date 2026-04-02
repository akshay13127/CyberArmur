# apps/dashboard/urls.py
from django.urls import path
from .views import dashboard_summary, traffic_chart_data, geo_attack_data, node_status_list

urlpatterns = [
    path("summary/",    dashboard_summary,    name="dashboard-summary"),
    path("traffic/",    traffic_chart_data,   name="dashboard-traffic"),
    path("geo/",        geo_attack_data,      name="dashboard-geo"),
    path("nodes/",      node_status_list,     name="dashboard-nodes"),
]
