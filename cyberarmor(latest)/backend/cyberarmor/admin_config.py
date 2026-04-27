"""
CyberArmour Django Admin configuration.
Import this in cyberarmor/__init__.py or apps.py to apply branding.
"""
from django.contrib import admin
 
# ── Admin site branding ───────────────────────────────────────────
admin.site.site_header  = "CyberArmour Admin"
admin.site.site_title   = "CyberArmour"
admin.site.index_title  = "Security Intelligence Platform"
admin.site.site_url     = "/home"       # "View Site" link in header → homepage
 