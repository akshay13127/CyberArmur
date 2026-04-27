from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ("accounts", "0001_initial"),
        ("threats", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="AlertLog",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ("alert_type", models.CharField(
                    choices=[("email","Email"),("webhook","Webhook"),("slack","Slack"),("sms","SMS")],
                    max_length=20,
                )),
                ("recipients", models.JSONField(default=list)),
                ("status", models.CharField(
                    choices=[("pending","Pending"),("sent","Sent"),("failed","Failed")],
                    default="pending", max_length=10,
                )),
                ("error_message", models.TextField(blank=True)),
                ("sent_at", models.DateTimeField(auto_now_add=True)),
                ("threat", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="alert_logs", to="threats.threatevent")),
            ],
            options={"db_table": "alert_logs", "ordering": ["-sent_at"]},
        ),
        migrations.CreateModel(
            name="AlertRule",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False)),
                ("name", models.CharField(max_length=200)),
                ("condition", models.CharField(
                    choices=[("severity_gte","Severity ≥"),("threat_type","Threat Type Is"),
                             ("rate","Attack Rate Exceeds"),("node","From Specific Node")],
                    max_length=30,
                )),
                ("condition_value", models.CharField(max_length=200)),
                ("alert_type", models.CharField(default="email", max_length=20)),
                ("recipients", models.JSONField(default=list)),
                ("is_active", models.BooleanField(default=True)),
                ("cooldown_minutes", models.IntegerField(default=15)),
                ("last_triggered", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("owner", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="alert_rules", to="accounts.user")),
            ],
            options={"db_table": "alert_rules", "ordering": ["-created_at"]},
        ),
    ]
