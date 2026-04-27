"""
Unit tests for ThreatDetectionEngine.
Run with: docker compose exec backend python manage.py test apps.threats
"""
from django.test import TestCase
from apps.threats.models import ThreatDetectionEngine, ThreatEvent


class ThreatDetectionEngineTests(TestCase):

    def _analyze(self, uri="", body="", method="GET"):
        log = {"request_uri": uri, "body": body, "method": method}
        return ThreatDetectionEngine.analyze_request(log)

    def test_sql_injection_detected(self):
        results = self._analyze(uri="/products?id=1 OR 1=1--")
        types = [r["threat_type"] for r in results]
        self.assertIn(ThreatEvent.ThreatType.SQL_INJECTION, types)

    def test_sql_union_detected(self):
        results = self._analyze(uri="/search?q=1 UNION SELECT password FROM users")
        types = [r["threat_type"] for r in results]
        self.assertIn(ThreatEvent.ThreatType.SQL_INJECTION, types)

    def test_xss_script_tag_detected(self):
        results = self._analyze(body="<script>alert(1)</script>")
        types = [r["threat_type"] for r in results]
        self.assertIn(ThreatEvent.ThreatType.XSS, types)

    def test_xss_event_handler_detected(self):
        results = self._analyze(body='<img src=x onerror="alert(1)">')
        types = [r["threat_type"] for r in results]
        self.assertIn(ThreatEvent.ThreatType.XSS, types)

    def test_path_traversal_detected(self):
        results = self._analyze(uri="/files?path=../../../../etc/passwd")
        types = [r["threat_type"] for r in results]
        self.assertIn(ThreatEvent.ThreatType.PATH_TRAVERSAL, types)

    def test_cmd_injection_detected(self):
        results = self._analyze(uri="/ping?host=localhost; cat /etc/passwd")
        types = [r["threat_type"] for r in results]
        self.assertIn(ThreatEvent.ThreatType.COMMAND_INJECTION, types)

    def test_clean_request_returns_empty(self):
        results = self._analyze(uri="/api/products", body='{"name": "Widget"}', method="POST")
        self.assertEqual(results, [])

    def test_sql_injection_severity_is_high(self):
        results = self._analyze(uri="/?id=1' OR '1'='1")
        sql = next((r for r in results if r["threat_type"] == ThreatEvent.ThreatType.SQL_INJECTION), None)
        self.assertIsNotNone(sql)
        self.assertEqual(sql["severity"], ThreatEvent.Severity.HIGH)

    def test_confidence_score_range(self):
        results = self._analyze(uri="/search?q=<script>alert(1)</script>")
        for r in results:
            self.assertGreaterEqual(r["confidence_score"], 0.0)
            self.assertLessEqual(r["confidence_score"], 1.0)
