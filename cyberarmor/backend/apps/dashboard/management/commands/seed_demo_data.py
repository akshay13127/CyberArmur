"""
python manage.py seed_demo_data

Creates:
- Admin user
- 3 demo nodes
- 50 sample threat events
- Sample alert rules
- Populates traffic snapshots
"""

import random
from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.contrib.auth import get_user_model

User = get_user_model()

SAMPLE_IPS = [
    '185.220.101.45', '91.108.4.50', '178.128.83.218',
    '45.33.32.156', '192.241.186.199', '104.248.11.247',
    '139.59.173.249', '128.199.158.128', '167.71.204.136',
    '10.0.0.15', '172.16.0.42',
]

SAMPLE_URIS = [
    "/?id=1' OR '1'='1",
    '/admin/login/?next=/admin/',
    "/?search=<script>alert('xss')</script>",
    '/wp-admin/admin-ajax.php',
    '/../../../etc/passwd',
    '/api/v1/users?limit=1000&offset=0',
    '/login',
    '/api/data?q=SELECT * FROM users',
    '/shell?cmd=ls -la',
    '/api/products',
]

THREAT_TYPES = [
    ('sql_injection', 'high', 0.87),
    ('xss', 'medium', 0.81),
    ('ddos', 'critical', 0.95),
    ('brute_force', 'high', 0.90),
    ('path_traversal', 'high', 0.88),
    ('cmd_injection', 'critical', 0.93),
    ('anomaly', 'medium', 0.72),
    ('port_scan', 'low', 0.65),
    ('bot_traffic', 'low', 0.70),
]

COUNTRIES = [
    ('CN', 'China'), ('RU', 'Russia'), ('US', 'United States'),
    ('DE', 'Germany'), ('NL', 'Netherlands'), ('BR', 'Brazil'),
    ('UA', 'Ukraine'), ('IN', 'India'), ('FR', 'France'),
]

DESCRIPTIONS = {
    'sql_injection': "SQL injection payload detected in request parameter. Attacker attempted to extract sensitive database records.",
    'xss': "Cross-site scripting payload found in query string. Script tag injection targeting user sessions.",
    'ddos': "Distributed denial-of-service attack detected. High request volume from multiple IPs.",
    'brute_force': "Multiple failed authentication attempts from single IP. Credential stuffing attack suspected.",
    'path_traversal': "Directory traversal attempt detected. Attacker tried to access /etc/passwd.",
    'cmd_injection': "Remote command injection payload detected. Attempted shell execution via web parameter.",
    'anomaly': "Unusual request pattern detected by ML model. Traffic profile deviates from baseline.",
    'port_scan': "Sequential port scanning detected from source IP.",
    'bot_traffic': "Automated bot traffic detected. User-agent and request pattern indicate non-human origin.",
}


class Command(BaseCommand):
    help = 'Seed demo data for CyberArmor'

    def handle(self, *args, **options):
        self.stdout.write('Seeding demo data...')

        # ── Admin user ─────────────────────────────────────────────
        admin, created = User.objects.get_or_create(
            email='admin@cyberarmor.io',
            defaults={
                'username': 'admin',
                'first_name': 'Admin',
                'last_name': 'User',
                'role': 'admin',
                'organization': 'CyberArmor Demo',
                'is_staff': True,
                'is_superuser': True,
                'receive_email_alerts': True,
            }
        )
        if created:
            admin.set_password('changeme123')
            admin.save()
            self.stdout.write(self.style.SUCCESS('  ✓ Admin user created (admin@cyberarmor.io / changeme123)'))
        else:
            self.stdout.write('  - Admin user already exists')

        # ── Analyst user ──────────────────────────────────────────
        analyst, _ = User.objects.get_or_create(
            email='analyst@cyberarmor.io',
            defaults={
                'username': 'analyst',
                'first_name': 'Security',
                'last_name': 'Analyst',
                'role': 'analyst',
                'organization': 'CyberArmor Demo',
                'receive_email_alerts': True,
                'alert_severity_threshold': 'medium',
            }
        )
        if _:
            analyst.set_password('changeme123')
            analyst.save()
            self.stdout.write(self.style.SUCCESS('  ✓ Analyst user created'))

        # ── Nodes ─────────────────────────────────────────────────
        import secrets
        from apps.nodes.models import Node

        demo_nodes = [
            {'name': 'prod-web-01', 'ip_address': '10.0.1.10', 'node_type': 'web_server', 'location': 'us-east-1', 'status': 'online'},
            {'name': 'prod-api-01', 'ip_address': '10.0.1.11', 'node_type': 'api_gateway', 'location': 'us-east-1', 'status': 'online'},
            {'name': 'prod-db-01',  'ip_address': '10.0.1.20', 'node_type': 'database',   'location': 'us-east-1', 'status': 'warning'},
            {'name': 'prod-web-02', 'ip_address': '10.0.2.10', 'node_type': 'web_server', 'location': 'eu-west-1', 'status': 'offline'},
        ]

        nodes = []
        for n in demo_nodes:
            node, created = Node.objects.get_or_create(
                name=n['name'], owner=admin,
                defaults={
                    **n,
                    'api_key': secrets.token_hex(32),
                    'cpu_usage': random.uniform(10, 85),
                    'memory_usage': random.uniform(20, 90),
                    'disk_usage': random.uniform(15, 75),
                    'last_seen': timezone.now() - timedelta(minutes=random.randint(0, 10)),
                }
            )
            nodes.append(node)
        self.stdout.write(self.style.SUCCESS(f'  ✓ {len(nodes)} nodes created'))

        # ── Threat events ─────────────────────────────────────────
        from apps.threats.models import ThreatEvent

        if ThreatEvent.objects.count() < 10:
            threats = []
            now = timezone.now()
            for i in range(80):
                ttype, severity, confidence = random.choice(THREAT_TYPES)
                country_code, country_name = random.choice(COUNTRIES)
                dt = now - timedelta(
                    hours=random.randint(0, 72),
                    minutes=random.randint(0, 59)
                )
                threats.append(ThreatEvent(
                    node=random.choice(nodes),
                    threat_type=ttype,
                    severity=severity,
                    status=random.choice(['open', 'open', 'investigating', 'mitigated']),
                    source_ip=random.choice(SAMPLE_IPS),
                    source_country=country_name,
                    target_url=f'http://{random.choice(nodes).ip_address}{random.choice(SAMPLE_URIS)}',
                    request_method=random.choice(['GET', 'POST', 'GET', 'PUT']),
                    confidence_score=confidence + random.uniform(-0.05, 0.05),
                    description=DESCRIPTIONS.get(ttype, 'Threat detected.'),
                    detected_at=dt,
                ))
            ThreatEvent.objects.bulk_create(threats)
            self.stdout.write(self.style.SUCCESS(f'  ✓ {len(threats)} threat events created'))

        # ── Traffic snapshots ─────────────────────────────────────
        from apps.dashboard.models import TrafficSnapshot

        if TrafficSnapshot.objects.count() < 10:
            snapshots = []
            now = timezone.now()
            for node in nodes:
                for minutes_ago in range(360, 0, -1):  # last 6 hours
                    base = 50 + random.randint(0, 200)
                    snapshots.append(TrafficSnapshot(
                        node=node,
                        total_requests=base,
                        error_count=max(0, random.randint(-5, base // 10)),
                        avg_response_time_ms=random.uniform(20, 800),
                        unique_ips=random.randint(5, 80),
                        recorded_at=now - timedelta(minutes=minutes_ago),
                    ))
            TrafficSnapshot.objects.bulk_create(snapshots, batch_size=500)
            self.stdout.write(self.style.SUCCESS(f'  ✓ {len(snapshots)} traffic snapshots created'))

        # ── Alert rules ───────────────────────────────────────────
        from apps.alerts.models import AlertRule

        if not AlertRule.objects.filter(owner=admin).exists():
            AlertRule.objects.create(
                owner=admin,
                name='Critical Threat Alert',
                condition='severity_gte',
                condition_value='critical',
                alert_type='email',
                recipients=['admin@cyberarmor.io'],
                cooldown_minutes=5,
            )
            AlertRule.objects.create(
                owner=admin,
                name='SQL Injection Alert',
                condition='threat_type',
                condition_value='sql_injection',
                alert_type='email',
                recipients=['admin@cyberarmor.io', 'analyst@cyberarmor.io'],
                cooldown_minutes=15,
            )
            self.stdout.write(self.style.SUCCESS('  ✓ Alert rules created'))

        self.stdout.write(self.style.SUCCESS('\n✅ Demo data seeded successfully!'))
        self.stdout.write('   Login: admin@cyberarmor.io / changeme123')
        self.stdout.write('   URL: http://localhost')
