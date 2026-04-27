from django.contrib import admin
from django.utils.html import format_html
from django.utils import timezone
from datetime import timedelta
from .models import ThreatEvent, ThreatRule


@admin.register(ThreatEvent)
class ThreatEventAdmin(admin.ModelAdmin):

    # ── List view ──────────────────────────────────────────────────
    list_display = (
        'id', 'threat_type_badge', 'severity_badge', 'status_badge',
        'source_ip', 'source_country', 'node_link',
        'confidence_pct', 'mitre_attack_technique',
        'detected_at_display',
    )
    list_display_links = ('id', 'threat_type_badge')
    list_filter = (
        'severity', 'status', 'threat_type',
        'node', 'node__owner',
    )
    search_fields = (
        'source_ip', 'source_country', 'target_url',
        'description', 'mitre_attack_technique',
        'node__name',
    )
    ordering = ('-detected_at',)
    list_per_page = 30
    date_hierarchy = 'detected_at'

    # ── Actions ────────────────────────────────────────────────────
    actions = [
        'mark_open', 'mark_investigating', 'mark_mitigated',
        'mark_false_positive', 'mark_closed',
    ]

    @admin.action(description='📂 Mark → Open')
    def mark_open(self, request, qs):
        qs.update(status=ThreatEvent.Status.OPEN)
        self.message_user(request, f'{qs.count()} threat(s) marked Open.')

    @admin.action(description='🔍 Mark → Investigating')
    def mark_investigating(self, request, qs):
        qs.update(status=ThreatEvent.Status.INVESTIGATING)
        self.message_user(request, f'{qs.count()} threat(s) marked Investigating.')

    @admin.action(description='✅ Mark → Mitigated')
    def mark_mitigated(self, request, qs):
        qs.update(status=ThreatEvent.Status.MITIGATED, resolved_at=timezone.now())
        self.message_user(request, f'{qs.count()} threat(s) marked Mitigated.')

    @admin.action(description='❌ Mark → False Positive')
    def mark_false_positive(self, request, qs):
        qs.update(status=ThreatEvent.Status.FALSE_POSITIVE)
        self.message_user(request, f'{qs.count()} threat(s) marked False Positive.')

    @admin.action(description='🔒 Mark → Closed')
    def mark_closed(self, request, qs):
        qs.update(status=ThreatEvent.Status.CLOSED, resolved_at=timezone.now())
        self.message_user(request, f'{qs.count()} threat(s) closed.')

    # ── Custom columns ─────────────────────────────────────────────
    @admin.display(description='Type', ordering='threat_type')
    def threat_type_badge(self, obj):
        colors = {
            'sql_injection':  '#e53e3e',
            'xss':            '#dd6b20',
            'ddos':           '#805ad5',
            'brute_force':    '#d69e2e',
            'path_traversal': '#d53f8c',
            'cmd_injection':  '#c53030',
            'anomaly':        '#0987a0',
            'port_scan':      '#2b6cb0',
            'bot_traffic':    '#4a5568',
        }
        color = colors.get(obj.threat_type, '#4a5568')
        return format_html(
            '<span style="background:{};color:#fff;padding:2px 8px;'
            'border-radius:10px;font-size:11px;white-space:nowrap;">{}</span>',
            color, obj.get_threat_type_display()
        )

    @admin.display(description='Severity', ordering='severity')
    def severity_badge(self, obj):
        styles = {
            'critical': ('background:#ff4444;color:#fff;', '🚨 CRITICAL'),
            'high':     ('background:#ff8800;color:#fff;', '🔴 HIGH'),
            'medium':   ('background:#d69e2e;color:#fff;', '🟡 MEDIUM'),
            'low':      ('background:#0088cc;color:#fff;', '🔵 LOW'),
            'info':     ('background:#666;color:#fff;',    'ℹ INFO'),
        }
        style, label = styles.get(obj.severity, ('background:#666;color:#fff;', obj.severity))
        return format_html(
            '<span style="{};padding:2px 8px;border-radius:10px;font-size:11px;">{}</span>',
            style, label
        )

    @admin.display(description='Status', ordering='status')
    def status_badge(self, obj):
        styles = {
            'open':           ('color:#ff4444;font-weight:700;', '● OPEN'),
            'investigating':  ('color:#ff8800;font-weight:700;', '🔍 INVESTIGATING'),
            'mitigated':      ('color:#00a86b;font-weight:700;', '✓ MITIGATED'),
            'false_positive': ('color:#888;',                    '✗ FALSE POS.'),
            'closed':         ('color:#666;',                    '🔒 CLOSED'),
        }
        style, label = styles.get(obj.status, ('color:#888;', obj.status))
        return format_html('<span style="{}">{}</span>', style, label)

    @admin.display(description='Node')
    def node_link(self, obj):
        if not obj.node:
            return '—'
        return format_html(
            '<a href="/admin/nodes/node/{}/change/">{}</a>',
            obj.node.id, obj.node.name
        )

    @admin.display(description='Confidence', ordering='confidence_score')
    def confidence_pct(self, obj):
        pct = int((obj.confidence_score or 0) * 100)
        color = '#ff4444' if pct >= 85 else '#ff8800' if pct >= 65 else '#666'
        return format_html(
            '<span style="color:{};font-weight:700;">{}%</span>', color, pct
        )

    @admin.display(description='Detected', ordering='detected_at')
    def detected_at_display(self, obj):
        return format_html(
            '<span style="white-space:nowrap;">{}</span>',
            obj.detected_at.strftime('%d %b %Y %H:%M')
        )

    # ── Detail form ────────────────────────────────────────────────
    fieldsets = (
        ('Classification', {
            'fields': ('threat_type', 'severity', 'status', 'confidence_score'),
        }),
        ('Source', {
            'fields': (
                'source_ip', 'source_country', 'source_city',
                'target_url', 'request_method', 'user_agent',
            ),
        }),
        ('Analysis', {
            'fields': (
                'description', 'mitre_attack_technique',
                'recommended_action', 'payload',
            ),
        }),
        ('Node', {
            'fields': ('node', 'assigned_to'),
        }),
        ('Tracking', {
            'fields': ('notes', 'resolved_at', 'mongo_log_id', 'es_doc_id'),
            'classes': ('collapse',),
        }),
        ('Timestamps', {
            'fields': ('detected_at', 'created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )
    readonly_fields = ('created_at', 'updated_at', 'detected_at')
    raw_id_fields = ('node', 'assigned_to')


@admin.register(ThreatRule)
class ThreatRuleAdmin(admin.ModelAdmin):

    list_display = (
        'name', 'rule_type_badge', 'threat_type', 'severity_badge',
        'is_active', 'is_builtin', 'created_by', 'created_at',
    )
    list_display_links = ('name',)
    list_filter = ('rule_type', 'threat_type', 'severity', 'is_active', 'is_builtin')
    search_fields = ('name', 'description', 'pattern')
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

    @admin.display(description='Type')
    def rule_type_badge(self, obj):
        colors = {'regex': '#0088cc', 'threshold': '#ff8800', 'ml': '#a855f7', 'composite': '#00a86b'}
        color = colors.get(obj.rule_type, '#666')
        return format_html(
            '<span style="background:{};color:#fff;padding:2px 7px;border-radius:8px;font-size:11px;">{}</span>',
            color, obj.get_rule_type_display()
        )

    @admin.display(description='Severity')
    def severity_badge(self, obj):
        colors = {'critical': '#ff4444', 'high': '#ff8800', 'medium': '#d69e2e', 'low': '#0088cc', 'info': '#666'}
        color = colors.get(obj.severity, '#666')
        return format_html(
            '<span style="color:{};font-weight:700;text-transform:uppercase;">{}</span>',
            color, obj.severity
        )

    fieldsets = (
        ('Rule Info', {
            'fields': ('name', 'description', 'rule_type', 'threat_type', 'severity'),
        }),
        ('Pattern', {
            'fields': ('pattern',),
        }),
        ('Settings', {
            'fields': ('is_active', 'is_builtin', 'created_by'),
        }),
    )
    readonly_fields = ('created_at',)
