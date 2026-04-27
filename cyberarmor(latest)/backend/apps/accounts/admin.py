from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.utils.html import format_html
from django.utils import timezone
from .models import User


@admin.register(User)
class CyberArmorUserAdmin(UserAdmin):
    """
    Full CRUD + filtering + sorting for the custom User model.
    """

    # ── List view ──────────────────────────────────────────────────
    list_display = (
        'email_display', 'username', 'full_name', 'role_badge',
        'organization', 'is_active_display', 'receive_email_alerts',
        'alert_severity_threshold', 'last_login_ip', 'date_joined',
    )
    list_display_links = ('email_display', 'username')
    list_filter = (
        'role', 'is_active', 'is_staff', 'is_superuser',
        'receive_email_alerts', 'alert_severity_threshold',
    )
    search_fields = ('email', 'username', 'first_name', 'last_name', 'organization')
    ordering = ('-date_joined',)
    list_per_page = 25
    date_hierarchy = 'date_joined'

    # ── Actions ────────────────────────────────────────────────────
    actions = [
        'make_admin', 'make_analyst', 'make_viewer',
        'activate_users', 'deactivate_users',
        'enable_email_alerts', 'disable_email_alerts',
    ]

    @admin.action(description='🔑 Set role → Admin')
    def make_admin(self, request, queryset):
        updated = queryset.update(role=User.Role.ADMIN)
        self.message_user(request, f'{updated} user(s) set to Admin.')

    @admin.action(description='🔎 Set role → Analyst')
    def make_analyst(self, request, queryset):
        updated = queryset.update(role=User.Role.ANALYST)
        self.message_user(request, f'{updated} user(s) set to Analyst.')

    @admin.action(description='👁 Set role → Viewer')
    def make_viewer(self, request, queryset):
        updated = queryset.update(role=User.Role.VIEWER)
        self.message_user(request, f'{updated} user(s) set to Viewer.')

    @admin.action(description='✅ Activate selected users')
    def activate_users(self, request, queryset):
        updated = queryset.update(is_active=True)
        self.message_user(request, f'{updated} user(s) activated.')

    @admin.action(description='🚫 Deactivate selected users')
    def deactivate_users(self, request, queryset):
        updated = queryset.update(is_active=False)
        self.message_user(request, f'{updated} user(s) deactivated.')

    @admin.action(description='🔔 Enable email alerts')
    def enable_email_alerts(self, request, queryset):
        queryset.update(receive_email_alerts=True)

    @admin.action(description='🔕 Disable email alerts')
    def disable_email_alerts(self, request, queryset):
        queryset.update(receive_email_alerts=False)

    # ── Custom display columns ─────────────────────────────────────
    @admin.display(description='Email', ordering='email')
    def email_display(self, obj):
        return format_html('<strong>{}</strong>', obj.email)

    @admin.display(description='Full Name')
    def full_name(self, obj):
        return f'{obj.first_name} {obj.last_name}'.strip() or '—'

    @admin.display(description='Role')
    def role_badge(self, obj):
        colors = {
            'admin':   ('#ff4444', '#fff'),
            'analyst': ('#ff8800', '#fff'),
            'viewer':  ('#00a86b', '#fff'),
        }
        bg, fg = colors.get(obj.role, ('#555', '#fff'))
        return format_html(
            '<span style="background:{};color:{};padding:2px 10px;border-radius:12px;'
            'font-size:11px;font-weight:700;text-transform:uppercase;">{}</span>',
            bg, fg, obj.get_role_display()
        )

    @admin.display(description='Active', boolean=True)
    def is_active_display(self, obj):
        return obj.is_active

    # ── Detail / Edit form ─────────────────────────────────────────
    fieldsets = (
        ('Authentication', {
            'fields': ('email', 'username', 'password'),
        }),
        ('Personal Info', {
            'fields': ('first_name', 'last_name', 'organization', 'phone', 'avatar'),
        }),
        ('Role & Permissions', {
            'fields': (
                'role', 'is_active', 'is_staff', 'is_superuser',
                'groups', 'user_permissions',
            ),
        }),
        ('Alert Settings', {
            'fields': ('receive_email_alerts', 'alert_severity_threshold', 'is_2fa_enabled'),
        }),
        ('Activity', {
            'fields': ('last_login', 'last_login_ip', 'date_joined'),
            'classes': ('collapse',),
        }),
    )
    readonly_fields = ('last_login', 'last_login_ip', 'date_joined')

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': (
                'email', 'username', 'first_name', 'last_name',
                'password1', 'password2', 'role', 'organization',
            ),
        }),
    )
