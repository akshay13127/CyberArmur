"""
Tests for CyberArmor threat detection engine and API endpoints.
Run with: python manage.py test apps.threats.tests
"""

from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework import status
from django.contrib.auth import get_user_model
from apps.threats.models import ThreatEvent, ThreatDetectionEngine
from apps.nodes.models import Node
import secrets

User = get_user_model()


class ThreatDetectionEngineTest(TestCase):
    """Unit tests for the pattern-based detection engine."""

    def test_sql_injection_or_clause(self):
        threats = ThreatDetectionEngine.analyze_request({
            "request_uri": "/?id=1' OR '1'='1",
            "body": "",
        })
        self.assertTrue(any(t["threat_type"] == "sql_injection" for t in threats))

    def test_sql_injection_union(self):
        threats = ThreatDetectionEngine.analyze_request({
            "request_uri": "/api?q=1 UNION SELECT username,password FROM users--",
        })
        self.assertTrue(any(t["threat_type"] == "sql_injection" for t in threats))

    def test_xss_script_tag(self):
        threats = ThreatDetectionEngine.analyze_request({
            "request_uri": "/?search=<script>alert(document.cookie)</script>",
        })
        self.assertTrue(any(t["threat_type"] == "xss" for t in threats))

    def test_xss_event_handler(self):
        threats = ThreatDetectionEngine.analyze_request({
            "request_uri": '/img?src=x onerror="alert(1)"',
        })
        self.assertTrue(any(t["threat_type"] == "xss" for t in threats))

    def test_path_traversal(self):
        threats = ThreatDetectionEngine.analyze_request({
            "request_uri": "/files?path=../../etc/passwd",
        })
        self.assertTrue(any(t["threat_type"] == "path_traversal" for t in threats))

    def test_command_injection(self):
        threats = ThreatDetectionEngine.analyze_request({
            "request_uri": "/ping?host=127.0.0.1; cat /etc/shadow",
        })
        self.assertTrue(any(t["threat_type"] == "cmd_injection" for t in threats))

    def test_clean_request_no_threats(self):
        threats = ThreatDetectionEngine.analyze_request({
            "request_uri": "/api/products?category=shoes&page=1",
            "body": '{"name": "John", "email": "john@example.com"}',
        })
        self.assertEqual(len(threats), 0)

    def test_confidence_score_range(self):
        threats = ThreatDetectionEngine.analyze_request({
            "request_uri": "/?q=SELECT * FROM users",
        })
        for t in threats:
            self.assertGreaterEqual(t["confidence_score"], 0.0)
            self.assertLessEqual(t["confidence_score"], 1.0)

    def test_threat_has_recommended_action(self):
        threats = ThreatDetectionEngine.analyze_request({
            "request_uri": "/?id=1 DROP TABLE users",
        })
        for t in threats:
            self.assertIn("recommended_action", t)
            self.assertTrue(len(t["recommended_action"]) > 0)


class ThreatAPITest(APITestCase):
    """Integration tests for Threat REST API."""

    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin@test.com", username="admin",
            password="testpass123", role="admin"
        )
        self.analyst = User.objects.create_user(
            email="analyst@test.com", username="analyst",
            password="testpass123", role="analyst"
        )
        self.node = Node.objects.create(
            owner=self.admin,
            name="test-node",
            ip_address="10.0.0.1",
            api_key=secrets.token_hex(32),
        )
        # Create sample threats
        for severity in ["critical", "high", "medium", "low"]:
            ThreatEvent.objects.create(
                node=self.node,
                threat_type="sql_injection",
                severity=severity,
                source_ip="1.2.3.4",
                confidence_score=0.9,
            )

    def test_list_threats_requires_auth(self):
        url = reverse("threat-list")
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_list_threats_as_admin(self):
        self.client.force_authenticate(user=self.admin)
        url = reverse("threat-list")
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 4)

    def test_filter_by_severity(self):
        self.client.force_authenticate(user=self.admin)
        url = reverse("threat-list")
        response = self.client.get(url, {"severity": "critical"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["severity"], "critical")

    def test_threat_summary_endpoint(self):
        self.client.force_authenticate(user=self.admin)
        url = reverse("threat-summary")
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("total_threats", response.data)
        self.assertIn("by_severity", response.data)
        self.assertIn("by_type", response.data)

    def test_update_threat_status(self):
        self.client.force_authenticate(user=self.admin)
        threat = ThreatEvent.objects.first()
        url = reverse("threat-detail", args=[threat.id])
        response = self.client.patch(url, {"status": "investigating"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        threat.refresh_from_db()
        self.assertEqual(threat.status, "investigating")

    def test_analyst_can_only_see_own_node_threats(self):
        # Create another user's node and threat
        other_user = User.objects.create_user(
            email="other@test.com", username="other",
            password="testpass123", role="analyst"
        )
        other_node = Node.objects.create(
            owner=other_user, name="other-node",
            ip_address="10.0.0.99", api_key=secrets.token_hex(32),
        )
        ThreatEvent.objects.create(
            node=other_node, threat_type="xss",
            severity="medium", source_ip="5.5.5.5", confidence_score=0.8,
        )
        self.client.force_authenticate(user=self.analyst)
        url = reverse("threat-list")
        response = self.client.get(url)
        # Analyst with no nodes sees 0 threats
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        for t in response.data["results"]:
            self.assertNotEqual(t.get("node_ip"), "10.0.0.99")


class LogIngestAPITest(APITestCase):
    """Test the log ingestion endpoint used by agents."""

    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin@test.com", username="admin2",
            password="testpass123", role="admin"
        )
        self.api_key = secrets.token_hex(32)
        self.node = Node.objects.create(
            owner=self.admin, name="agent-node",
            ip_address="10.0.0.5", api_key=self.api_key,
        )

    def test_ingest_requires_node_key(self):
        url = reverse("log-ingest")
        response = self.client.post(url, {"remote_addr": "1.2.3.4", "request_uri": "/"})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_ingest_with_valid_key(self):
        url = reverse("log-ingest")
        response = self.client.post(
            url,
            {"remote_addr": "1.2.3.4", "request_uri": "/api/products", "status_code": 200},
            HTTP_X_NODE_KEY=self.api_key,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn("id", response.data)

    def test_ingest_invalid_key(self):
        url = reverse("log-ingest")
        response = self.client.post(
            url,
            {"remote_addr": "1.2.3.4"},
            HTTP_X_NODE_KEY="invalid-key-xyz",
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
