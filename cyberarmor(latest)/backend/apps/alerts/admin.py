from django.contrib import admin
from django.utils.html import format_html
from .models import AlertLog, AlertRule


@admin.register(AlertLog)
class AlertLogAdmin(admin.ModelAdmin):

    list_display = (
        'id', 'threat_link', 'alert_type_badge', 'status_badge',
        'recipients_display', 'sent_at',
    )
    list_display_links = ('id',)
    list_filter = ('alert_type', 'status')
    search_fields = ('threat__source_ip', 'recipients')
    ordering = ('-sent_at',)
    list_per_page = 30
    date_hierarchy = 'sent_at'

    # Alert logs are system-generated; no add/change
    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    @admin.display(description='Threat')
    def threat_link(self, obj):
        return format_html(
            '<a href="/admin/threats/threatevent/{}/change/">Threat #{}</a>',
            obj.threat.id, obj.threat.id
        )

    @admin.display(description='Alert Type')
    def alert_type_badge(self, obj):
        colors = {'email': '#0088cc', 'webhook': '#a855f7', 'slack': '#4a154b', 'sms': '#00a86b'}
        color = colors.get(obj.alert_type, '#666')
        return format_html(
            '<span style="background:{};color:#fff;padding:2px 8px;border-radius:8px;font-size:11px;">{}</span>',
            color, obj.get_alert_type_display()
        )

    @admin.display(description='Status')
    def status_badge(self, obj):
        styles = {
            'sent':    ('color:#00a86b;font-weight:700;', '✓ Sent'),
            'failed':  ('color:#ff4444;font-weight:700;', '✗ Failed'),
            'pending': ('color:#ff8800;font-weight:700;', '⏳ Pending'),
        }
        style, label = styles.get(obj.status, ('color:#888;', obj.status))
        return format_html('<span style="{}">{}</span>', style, label)

    @admin.display(description='Recipients')
    def recipients_display(self, obj):
        recipients = obj.recipients if isinstance(obj.recipients, list) else []
        display = ', '.join(recipients[:2])
        if len(recipients) > 2:
            display += f' +{len(recipients)-2} more'
        return display or '—'

    readonly_fields = (
        'threat', 'alert_type', 'recipients',
        'status', 'error_message', 'sent_at',
    )


@admin.register(AlertRule)
class AlertRuleAdmin(admin.ModelAdmin):

    list_display = (
        'name', 'owner_link', 'condition_display', 'alert_type_badge',
        'cooldown_minutes', 'is_active', 'last_triggered', 'created_at',
    )
    list_display_links = ('name',)
    list_filter = ('alert_type', 'condition', 'is_active', 'owner')
    search_fields = ('name', 'owner__email', 'condition_value')
    ordering = ('-created_at',)
    list_per_page = 25
    list_editable = ('is_active',)
    actions = ['activate_rules', 'deactivate_rules']

    @admin.action(description='✅ Activate selected rules')
    def activate_rules(self, request, qs):
        qs.update(is_active=True)

    @admin.action(description='🚫 Deactivate selected rules')
    def deactivate_rules(self, request, qs):
        qs.update(is_active=False)

    @admin.display(description='Owner')
    def owner_link(self, obj):
        return format_html(
            '<a href="/admin/accounts/user/{}/change/">{}</a>',
            obj.owner.id, obj.owner.email
        )

    @admin.display(description='Condition')
    def condition_display(self, obj):
        return format_html(
            '<span style="font-family:monospace;font-size:12px;">{}: <strong>{}</strong></span>',
            obj.get_condition_display(), obj.condition_value
        )

    @admin.display(description='Alert Type')
    def alert_type_badge(self, obj):
        colors = {'email': '#0088cc', 'webhook': '#a855f7', 'slack': '#4a154b', 'sms': '#00a86b'}
        color = colors.get(obj.alert_type, '#666')
        return format_html(
            '<span style="background:{};color:#fff;padding:2px 8px;border-radius:8px;font-size:11px;">{}</span>',
            color, obj.alert_type.upper()
        )

    fieldsets = (
        ('Rule Definition', {
            'fields': ('name', 'owner', 'condition', 'condition_value'),
        }),
        ('Notification', {
            'fields': ('alert_type', 'recipients', 'cooldown_minutes'),
        }),
        ('Status', {
            'fields': ('is_active', 'last_triggered'),
        }),
    )
    readonly_fields = ('last_triggered', 'created_at')
