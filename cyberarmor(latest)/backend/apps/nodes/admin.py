from django.contrib import admin
from django.utils.html import format_html
from django.utils import timezone
from datetime import timedelta
from .models import Node, NodeHeartbeat


class NodeHeartbeatInline(admin.TabularInline):
    """Show last 10 heartbeats inline on the Node detail page."""
    model = NodeHeartbeat
    extra = 0
    max_num = 10
    readonly_fields = (
        'cpu_usage', 'memory_usage', 'disk_usage',
        'network_in_bytes', 'network_out_bytes',
        'active_connections', 'recorded_at',
    )
    fields = readonly_fields
    ordering = ('-recorded_at',)
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Node)
class NodeAdmin(admin.ModelAdmin):

    # ── List view ──────────────────────────────────────────────────
    list_display = (
        'name', 'ip_address', 'node_type_badge', 'status_badge',
        'owner_link', 'location', 'cpu_bar', 'mem_bar',
        'threat_count_display', 'last_seen_display', 'is_active',
    )
    list_display_links = ('name',)
    list_filter = ('status', 'node_type', 'is_active', 'owner')
    search_fields = ('name', 'ip_address', 'hostname', 'location', 'owner__email')
    ordering = ('-created_at',)
    list_per_page = 25
    date_hierarchy = 'created_at'
    list_editable = ('is_active',)

    # ── Actions ────────────────────────────────────────────────────
    actions = [
        'mark_online', 'mark_offline', 'activate_nodes', 'deactivate_nodes',
    ]

    @admin.action(description='🟢 Mark selected nodes as Online')
    def mark_online(self, request, queryset):
        queryset.update(status=Node.Status.ONLINE)
        self.message_user(request, f'{queryset.count()} node(s) marked online.')

    @admin.action(description='🔴 Mark selected nodes as Offline')
    def mark_offline(self, request, queryset):
        queryset.update(status=Node.Status.OFFLINE)
        self.message_user(request, f'{queryset.count()} node(s) marked offline.')

    @admin.action(description='✅ Activate monitoring')
    def activate_nodes(self, request, queryset):
        queryset.update(is_active=True)

    @admin.action(description='🚫 Deactivate monitoring')
    def deactivate_nodes(self, request, queryset):
        queryset.update(is_active=False)

    # ── Custom columns ─────────────────────────────────────────────
    @admin.display(description='Type')
    def node_type_badge(self, obj):
        colors = {
            'web_server':    '#0088cc',
            'database':      '#a855f7',
            'api_gateway':   '#00a86b',
            'firewall':      '#ff4444',
            'load_balancer': '#ff8800',
            'microservice':  '#00d4ff',
        }
        color = colors.get(obj.node_type, '#666')
        return format_html(
            '<span style="background:{};color:#fff;padding:2px 8px;'
            'border-radius:10px;font-size:11px;">{}</span>',
            color, obj.get_node_type_display()
        )

    @admin.display(description='Status')
    def status_badge(self, obj):
        colors = {
            'online':   ('#00a86b', '🟢'),
            'offline':  ('#ff4444', '🔴'),
            'warning':  ('#ff8800', '🟡'),
            'critical': ('#cc0000', '🚨'),
            'unknown':  ('#666',    '⚪'),
        }
        color, icon = colors.get(obj.status, ('#666', '⚪'))
        return format_html(
            '{} <span style="color:{};font-weight:700;">{}</span>',
            icon, color, obj.get_status_display()
        )

    @admin.display(description='Owner')
    def owner_link(self, obj):
        return format_html(
            '<a href="/admin/accounts/user/{}/change/">{}</a>',
            obj.owner.id, obj.owner.email
        )

    @admin.display(description='CPU')
    def cpu_bar(self, obj):
        if obj.cpu_usage is None:
            return '—'
        pct = min(int(obj.cpu_usage), 100)
        color = '#ff4444' if pct > 90 else '#ff8800' if pct > 70 else '#00a86b'
        return format_html(
            '<div style="width:80px;background:#222;border-radius:3px;height:8px;">'
            '<div style="width:{}%;background:{};height:8px;border-radius:3px;"></div>'
            '</div> <small>{}%</small>',
            pct, color, pct
        )

    @admin.display(description='MEM')
    def mem_bar(self, obj):
        if obj.memory_usage is None:
            return '—'
        pct = min(int(obj.memory_usage), 100)
        color = '#ff4444' if pct > 90 else '#ff8800' if pct > 70 else '#00a86b'
        return format_html(
            '<div style="width:80px;background:#222;border-radius:3px;height:8px;">'
            '<div style="width:{}%;background:{};height:8px;border-radius:3px;"></div>'
            '</div> <small>{}%</small>',
            pct, color, pct
        )

    @admin.display(description='Threats')
    def threat_count_display(self, obj):
        count = obj.threats.filter(status='open').count()
        if count == 0:
            return format_html('<span style="color:#00a86b;">0</span>')
        return format_html(
            '<span style="color:#ff4444;font-weight:700;">{}</span>', count
        )

    @admin.display(description='Last Seen')
    def last_seen_display(self, obj):
        if not obj.last_seen:
            return format_html('<span style="color:#666;">Never</span>')
        delta = timezone.now() - obj.last_seen
        if delta < timedelta(minutes=5):
            color, label = '#00a86b', 'Just now'
        elif delta < timedelta(hours=1):
            color, label = '#ff8800', f'{int(delta.seconds/60)}m ago'
        else:
            color, label = '#ff4444', obj.last_seen.strftime('%d %b %H:%M')
        return format_html('<span style="color:{};">{}</span>', color, label)

    # ── Inline ─────────────────────────────────────────────────────
    inlines = [NodeHeartbeatInline]

    # ── Detail form ────────────────────────────────────────────────
    fieldsets = (
        ('Identity', {
            'fields': ('name', 'description', 'owner', 'is_active'),
        }),
        ('Network', {
            'fields': ('ip_address', 'hostname', 'node_type', 'location', 'tags'),
        }),
        ('Status', {
            'fields': ('status', 'api_key', 'last_seen'),
        }),
        ('Metrics', {
            'fields': (
                'cpu_usage', 'memory_usage', 'disk_usage',
                'network_in_bytes', 'network_out_bytes',
            ),
            'classes': ('collapse',),
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )
    readonly_fields = ('api_key', 'last_seen', 'created_at', 'updated_at')


@admin.register(NodeHeartbeat)
class NodeHeartbeatAdmin(admin.ModelAdmin):

    list_display = (
        'node', 'cpu_usage', 'memory_usage', 'disk_usage',
        'active_connections', 'recorded_at',
    )
    list_filter = ('node', 'node__status')
    search_fields = ('node__name', 'node__ip_address')
    ordering = ('-recorded_at',)
    list_per_page = 50
    date_hierarchy = 'recorded_at'
    readonly_fields = (
        'node', 'cpu_usage', 'memory_usage', 'disk_usage',
        'network_in_bytes', 'network_out_bytes',
        'active_connections', 'recorded_at',
    )

    def has_add_permission(self, request):
        return False  # Heartbeats are created by agents only

    def has_change_permission(self, request, obj=None):
        return False  # Read-only
