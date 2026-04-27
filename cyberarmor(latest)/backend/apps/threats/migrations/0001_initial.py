from django.db import migrations, models
import django.db.models.deletion
import django.utils.timezone


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ("accounts", "0001_initial"),
        ("nodes", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="ThreatRule",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ("name", models.CharField(max_length=200)),
                ("description", models.TextField(blank=True)),
                ("rule_type", models.CharField(
                    choices=[("regex","Regex Pattern"),("threshold","Threshold"),("ml","ML Model"),("composite","Composite")],
                    max_length=20,
                )),
                ("threat_type", models.CharField(max_length=30)),
                ("severity", models.CharField(max_length=10)),
                ("pattern", models.TextField()),
                ("is_active", models.BooleanField(default=True)),
                ("is_builtin", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("created_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to="accounts.user")),
            ],
            options={"db_table": "threat_rules"},
        ),
        migrations.CreateModel(
            name="ThreatEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ("threat_type", models.CharField(
                    choices=[("sql_injection","SQL Injection"),("xss","Cross-Site Scripting (XSS)"),
                             ("ddos","DDoS Attack"),("brute_force","Brute Force"),
                             ("path_traversal","Path Traversal"),("cmd_injection","Command Injection"),
                             ("csrf","CSRF Attack"),("anomaly","Anomaly Detected"),
                             ("port_scan","Port Scan"),("bot_traffic","Bot Traffic"),
                             ("malware","Malware Detected"),("data_exfil","Data Exfiltration")],
                    max_length=30,
                )),
                ("severity", models.CharField(
                    choices=[("info","Info"),("low","Low"),("medium","Medium"),("high","High"),("critical","Critical")],
                    default="medium", max_length=10,
                )),
                ("status", models.CharField(
                    choices=[("open","Open"),("investigating","Investigating"),("mitigated","Mitigated"),
                             ("false_positive","False Positive"),("closed","Closed")],
                    default="open", max_length=20,
                )),
                ("source_ip", models.GenericIPAddressField(blank=True, null=True)),
                ("source_country", models.CharField(blank=True, max_length=100)),
                ("source_city", models.CharField(blank=True, max_length=100)),
                ("target_url", models.URLField(blank=True, max_length=2000)),
                ("request_method", models.CharField(blank=True, max_length=10)),
                ("payload", models.TextField(blank=True)),
                ("user_agent", models.TextField(blank=True)),
                ("confidence_score", models.FloatField(default=0.0)),
                ("description", models.TextField(blank=True)),
                ("mitre_attack_technique", models.CharField(blank=True, max_length=20)),
                ("recommended_action", models.TextField(blank=True)),
                ("notes", models.TextField(blank=True)),
                ("mongo_log_id", models.CharField(blank=True, max_length=24)),
                ("es_doc_id", models.CharField(blank=True, max_length=50)),
                ("detected_at", models.DateTimeField(default=django.utils.timezone.now)),
                ("resolved_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("node", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="threats", to="nodes.node")),
                ("assigned_to", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="assigned_threats", to="accounts.user")),
            ],
            options={"db_table": "threat_events", "ordering": ["-detected_at"]},
        ),
        migrations.AddIndex(model_name="threatevent", index=models.Index(fields=["threat_type", "severity"], name="threat_type_sev_idx")),
        migrations.AddIndex(model_name="threatevent", index=models.Index(fields=["source_ip"], name="threat_source_ip_idx")),
        migrations.AddIndex(model_name="threatevent", index=models.Index(fields=["node", "detected_at"], name="threat_node_time_idx")),
        migrations.AddIndex(model_name="threatevent", index=models.Index(fields=["status"], name="threat_status_idx")),
    ]
