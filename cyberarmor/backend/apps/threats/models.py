import re
import json
from django.db import models
from django.utils import timezone
from apps.accounts.models import User
from apps.nodes.models import Node


class ThreatEvent(models.Model):
    """A detected threat/attack event."""

    class ThreatType(models.TextChoices):
        SQL_INJECTION = "sql_injection", "SQL Injection"
        XSS = "xss", "Cross-Site Scripting (XSS)"
        DDOS = "ddos", "DDoS Attack"
        BRUTE_FORCE = "brute_force", "Brute Force"
        PATH_TRAVERSAL = "path_traversal", "Path Traversal"
        COMMAND_INJECTION = "cmd_injection", "Command Injection"
        CSRF = "csrf", "CSRF Attack"
        ANOMALY = "anomaly", "Anomaly Detected"
        PORT_SCAN = "port_scan", "Port Scan"
        BOT_TRAFFIC = "bot_traffic", "Bot Traffic"
        MALWARE = "malware", "Malware Detected"
        DATA_EXFILTRATION = "data_exfil", "Data Exfiltration"

    class Severity(models.TextChoices):
        INFO = "info", "Info"
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"
        CRITICAL = "critical", "Critical"

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        INVESTIGATING = "investigating", "Investigating"
        MITIGATED = "mitigated", "Mitigated"
        FALSE_POSITIVE = "false_positive", "False Positive"
        CLOSED = "closed", "Closed"

    node = models.ForeignKey(Node, on_delete=models.CASCADE, related_name="threats", null=True, blank=True)
    threat_type = models.CharField(max_length=30, choices=ThreatType.choices)
    severity = models.CharField(max_length=10, choices=Severity.choices, default=Severity.MEDIUM)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN)

    # Attack details
    source_ip = models.GenericIPAddressField(null=True, blank=True)
    source_country = models.CharField(max_length=100, blank=True)
    source_city = models.CharField(max_length=100, blank=True)
    target_url = models.URLField(max_length=2000, blank=True)
    request_method = models.CharField(max_length=10, blank=True)
    payload = models.TextField(blank=True)  # sanitized payload snippet
    user_agent = models.TextField(blank=True)

    # Analysis
    confidence_score = models.FloatField(default=0.0)  # 0.0 - 1.0
    description = models.TextField(blank=True)
    mitre_attack_technique = models.CharField(max_length=20, blank=True)  # e.g. T1190
    recommended_action = models.TextField(blank=True)

    # Tracking
    assigned_to = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="assigned_threats"
    )
    resolved_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)

    # Raw log reference (MongoDB ObjectId)
    mongo_log_id = models.CharField(max_length=24, blank=True)
    es_doc_id = models.CharField(max_length=50, blank=True)

    detected_at = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "threat_events"
        ordering = ["-detected_at"]
        indexes = [
            models.Index(fields=["threat_type", "severity"]),
            models.Index(fields=["source_ip"]),
            models.Index(fields=["node", "detected_at"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"{self.threat_type} from {self.source_ip} [{self.severity}]"


class ThreatRule(models.Model):
    """User-defined or built-in detection rules."""

    class RuleType(models.TextChoices):
        REGEX = "regex", "Regex Pattern"
        THRESHOLD = "threshold", "Threshold"
        ML = "ml", "ML Model"
        COMPOSITE = "composite", "Composite"

    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    rule_type = models.CharField(max_length=20, choices=RuleType.choices)
    threat_type = models.CharField(max_length=30, choices=ThreatEvent.ThreatType.choices)
    severity = models.CharField(max_length=10, choices=ThreatEvent.Severity.choices)
    pattern = models.TextField()  # regex or JSON config
    is_active = models.BooleanField(default=True)
    is_builtin = models.BooleanField(default=False)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "threat_rules"

    def __str__(self):
        return f"{self.name} ({self.rule_type})"


class ThreatDetectionEngine:
    """Core threat detection logic."""

    SQL_PATTERNS = [
        r"(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|TRUNCATE)\b)",
        r"(--|;|\/\*|\*\/|xp_|sp_)",
        r"(\bOR\b\s+[\'\"]?\w+[\'\"]?\s*=\s*[\'\"]?\w+[\'\"]?)",
        r"(SLEEP\s*\(|BENCHMARK\s*\(|WAITFOR\s+DELAY)",
        r"(\bINFORMATION_SCHEMA\b|\bSYSCOLUMNS\b)",
    ]
    XSS_PATTERNS = [
        r"<script[^>]*>",
        r"javascript\s*:",
        r"on\w+\s*=\s*[\"']",
        r"<iframe[^>]*>",
        r"document\.(cookie|location|write)",
        r"eval\s*\(",
    ]
    PATH_TRAVERSAL_PATTERNS = [
        r"\.\./",
        r"\.\.\\",
        r"%2e%2e%2f",
        r"%252e%252e%252f",
    ]
    CMD_INJECTION_PATTERNS = [
        r"[;&|`]\s*(ls|cat|rm|wget|curl|nc|bash|sh|python|perl|ruby)",
        r"\$\(.*\)",
        r"`.*`",
    ]

    @classmethod
    def analyze_request(cls, log_entry: dict) -> list[dict]:
        """Analyze a single log entry and return detected threats."""
        threats = []
        payload = json.dumps(log_entry)

        for pattern in cls.SQL_PATTERNS:
            if re.search(pattern, payload, re.IGNORECASE):
                threats.append({
                    "threat_type": ThreatEvent.ThreatType.SQL_INJECTION,
                    "severity": ThreatEvent.Severity.HIGH,
                    "confidence_score": 0.85,
                    "description": "SQL injection pattern detected in request.",
                    "mitre_attack_technique": "T1190",
                    "recommended_action": "Block IP, inspect database query logs, validate all inputs.",
                })
                break

        for pattern in cls.XSS_PATTERNS:
            if re.search(pattern, payload, re.IGNORECASE):
                threats.append({
                    "threat_type": ThreatEvent.ThreatType.XSS,
                    "severity": ThreatEvent.Severity.MEDIUM,
                    "confidence_score": 0.80,
                    "description": "Cross-site scripting (XSS) payload detected.",
                    "mitre_attack_technique": "T1059.007",
                    "recommended_action": "Sanitize output, implement CSP headers.",
                })
                break

        for pattern in cls.PATH_TRAVERSAL_PATTERNS:
            if re.search(pattern, payload, re.IGNORECASE):
                threats.append({
                    "threat_type": ThreatEvent.ThreatType.PATH_TRAVERSAL,
                    "severity": ThreatEvent.Severity.HIGH,
                    "confidence_score": 0.90,
                    "description": "Directory traversal attempt detected.",
                    "mitre_attack_technique": "T1083",
                    "recommended_action": "Validate file paths, restrict directory access.",
                })
                break

        for pattern in cls.CMD_INJECTION_PATTERNS:
            if re.search(pattern, payload, re.IGNORECASE):
                threats.append({
                    "threat_type": ThreatEvent.ThreatType.COMMAND_INJECTION,
                    "severity": ThreatEvent.Severity.CRITICAL,
                    "confidence_score": 0.92,
                    "description": "Command injection attempt detected.",
                    "mitre_attack_technique": "T1059",
                    "recommended_action": "Block IP immediately, audit server commands.",
                })
                break

        return threats
