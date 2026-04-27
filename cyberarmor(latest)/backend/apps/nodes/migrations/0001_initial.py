from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="Node",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ("name", models.CharField(max_length=200)),
                ("description", models.TextField(blank=True)),
                ("ip_address", models.GenericIPAddressField()),
                ("hostname", models.CharField(blank=True, max_length=253)),
                ("node_type", models.CharField(
                    choices=[("web_server","Web Server"),("database","Database"),("api_gateway","API Gateway"),
                             ("firewall","Firewall"),("load_balancer","Load Balancer"),("microservice","Microservice"),("other","Other")],
                    default="web_server", max_length=30,
                )),
                ("status", models.CharField(
                    choices=[("online","Online"),("offline","Offline"),("warning","Warning"),("critical","Critical"),("unknown","Unknown")],
                    default="unknown", max_length=20,
                )),
                ("api_key", models.CharField(max_length=64, unique=True)),
                ("location", models.CharField(blank=True, max_length=200)),
                ("tags", models.JSONField(default=list)),
                ("is_active", models.BooleanField(default=True)),
                ("last_seen", models.DateTimeField(blank=True, null=True)),
                ("cpu_usage", models.FloatField(blank=True, null=True)),
                ("memory_usage", models.FloatField(blank=True, null=True)),
                ("disk_usage", models.FloatField(blank=True, null=True)),
                ("network_in_bytes", models.BigIntegerField(default=0)),
                ("network_out_bytes", models.BigIntegerField(default=0)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="nodes", to="accounts.user")),
            ],
            options={"db_table": "nodes", "ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="NodeHeartbeat",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ("cpu_usage", models.FloatField()),
                ("memory_usage", models.FloatField()),
                ("disk_usage", models.FloatField()),
                ("network_in_bytes", models.BigIntegerField(default=0)),
                ("network_out_bytes", models.BigIntegerField(default=0)),
                ("active_connections", models.IntegerField(default=0)),
                ("recorded_at", models.DateTimeField(auto_now_add=True)),
                ("node", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="heartbeats", to="nodes.node")),
            ],
            options={"db_table": "node_heartbeats", "ordering": ["-recorded_at"]},
        ),
        migrations.AddIndex(
            model_name="nodeheartbeat",
            index=models.Index(fields=["node", "recorded_at"], name="node_heartbeats_node_idx"),
        ),
    ]
