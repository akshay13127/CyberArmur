from django.apps import AppConfig

class CyberarmorConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'cyberarmor'

    def ready(self):
        # This code runs once Django is fully loaded
        from django.contrib import admin
        admin.site.site_header  = "CyberArmour Admin"
        admin.site.site_title   = "CyberArmour"
        admin.site.index_title  = "Security Intelligence Platform"
        admin.site.site_url     = "/home" 