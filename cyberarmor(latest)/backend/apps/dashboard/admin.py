from django.contrib import admin
from django.utils.html import format_html
from .models import TrafficSnapshot, GeoAttackStat


@admin.register(TrafficSnapshot)
class TrafficSnapshotAdmin(admin.ModelAdmin):

    list_display = (
        'node', 'recorded_at', 'total_requests',
        'error_count', 'error_rate_display',
        'avg_response_time_ms', 'unique_ips',
    )
    list_display_links = ('node', 'recorded_at')
    list_filter = ('node', 'node__owner')
    search_fields = ('node__name', 'node__ip_address')
    ordering = ('-recorded_at',)
    list_per_page = 50
    date_hierarchy = 'recorded_at'

    def has_add_permission(self, request):
        return False  # Created by Celery tasks only

    def has_change_permission(self, request, obj=None):
        return False  # Read-only analytics data

    @admin.display(description='Error Rate')
    def error_rate_display(self, obj):
        if not obj.total_requests:
            return '—'
        rate = (obj.error_count / obj.total_requests) * 100
        color = '#ff4444' if rate > 10 else '#ff8800' if rate > 5 else '#00a86b'
        return format_html(
            '<span style="color:{};font-weight:700;">{:.1f}%</span>',
            color, rate
        )

    readonly_fields = (
        'node', 'total_requests', 'error_count',
        'avg_response_time_ms', 'unique_ips',
        'bytes_transferred', 'recorded_at',
    )


@admin.register(GeoAttackStat)
class GeoAttackStatAdmin(admin.ModelAdmin):

    list_display = (
        'country_code', 'country_name', 'attack_count_display',
        'threat_types_display', 'last_updated',
    )
    list_display_links = ('country_code', 'country_name')
    search_fields = ('country_code', 'country_name')
    ordering = ('-attack_count',)
    list_per_page = 50
    readonly_fields = ('last_updated',)

    @admin.display(description='Attack Count', ordering='attack_count')
    def attack_count_display(self, obj):
        color = '#ff4444' if obj.attack_count > 1000 else '#ff8800' if obj.attack_count > 100 else '#666'
        return format_html(
            '<span style="color:{};font-weight:700;">{:,}</span>',
            color, obj.attack_count
        )

    @admin.display(description='Threat Types')
    def threat_types_display(self, obj):
        if not obj.threat_types:
            return '—'
        types = obj.threat_types if isinstance(obj.threat_types, dict) else {}
        parts = [f'<span style="background:#333;padding:1px 6px;border-radius:4px;font-size:11px;">{k}: {v}</span>' for k, v in list(types.items())[:4]]
        return format_html(' '.join(parts))
