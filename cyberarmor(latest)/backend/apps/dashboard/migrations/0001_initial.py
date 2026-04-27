from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ("nodes", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="TrafficSnapshot",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ("total_requests", models.IntegerField(default=0)),
                ("error_count", models.IntegerField(default=0)),
                ("avg_response_time_ms", models.FloatField(default=0)),
                ("unique_ips", models.IntegerField(default=0)),
                ("bytes_transferred", models.BigIntegerField(default=0)),
                ("recorded_at", models.DateTimeField()),
                ("node", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="traffic_snapshots", to="nodes.node")),
            ],
            options={"db_table": "traffic_snapshots", "ordering": ["-recorded_at"]},
        ),
        migrations.CreateModel(
            name="GeoAttackStat",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ("country_code", models.CharField(max_length=2)),
                ("country_name", models.CharField(max_length=100)),
                ("attack_count", models.IntegerField(default=0)),
                ("threat_types", models.JSONField(default=dict)),
                ("last_updated", models.DateTimeField(auto_now=True)),
            ],
            options={"db_table": "geo_attack_stats", "ordering": ["-attack_count"]},
        ),
        migrations.AddIndex(
            model_name="trafficsnapshot",
            index=models.Index(fields=["node", "recorded_at"], name="traffic_node_time_idx"),
        ),
        migrations.AlterUniqueTogether(
            name="geoattackstat",
            unique_together={("country_code",)},
        ),
    ]
