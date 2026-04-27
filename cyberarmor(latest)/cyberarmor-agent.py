#!/usr/bin/env python3
"""
CyberArmour Agent v1.1 - macOS Compatible
Fixed: psutil.net_connections() permission error on macOS
"""

import os, sys, json, time, socket, logging, argparse, threading, subprocess
from datetime import datetime, timezone

try:
    import psutil
except ImportError:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "psutil", "-q"])
    import psutil

try:
    import requests
except ImportError:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "requests", "-q"])
    import requests

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(message)s', datefmt='%H:%M:%S')
log = logging.getLogger("cyberarmour-agent")

def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

def get_active_connections():
    """Get connection count safely - handles macOS permission error."""
    try:
        # Try system-wide first
        return len(psutil.net_connections(kind='inet'))
    except (psutil.AccessDenied, PermissionError):
        try:
            # macOS fallback: count only current process connections
            return len(psutil.Process().net_connections(kind='inet'))
        except Exception:
            try:
                # Last resort: use netstat via shell
                result = subprocess.run(
                    ['netstat', '-an'],
                    capture_output=True, text=True, timeout=3
                )
                lines = [l for l in result.stdout.split('\n') if 'ESTABLISHED' in l]
                return len(lines)
            except Exception:
                return 0  # Return 0 rather than crash

def collect_metrics():
    """Collect real-time system metrics - macOS safe."""
    cpu     = psutil.cpu_percent(interval=1)
    mem     = psutil.virtual_memory()
    disk    = psutil.disk_usage('/')
    net     = psutil.net_io_counters()
    conns   = get_active_connections()  # ← fixed

    return {
        "cpu_usage":          round(cpu, 2),
        "memory_usage":       round(mem.percent, 2),
        "disk_usage":         round(disk.percent, 2),
        "network_in_bytes":   net.bytes_recv,
        "network_out_bytes":  net.bytes_sent,
        "active_connections": conns,
        "memory_total_gb":    round(mem.total / (1024**3), 2),
        "memory_used_gb":     round(mem.used  / (1024**3), 2),
        "disk_total_gb":      round(disk.total / (1024**3), 2),
        "disk_used_gb":       round(disk.used  / (1024**3), 2),
        "cpu_count":          psutil.cpu_count(),
        "load_avg":           list(os.getloadavg()) if hasattr(os, 'getloadavg') else [0, 0, 0],
    }

def parse_access_log_line(line):
    import re
    pattern = r'(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+) \S+" (\d+) (\d+) "([^"]*)" "([^"]*)"'
    m = re.match(pattern, line.strip())
    if not m:
        return None
    return {
        "remote_addr":      m.group(1),
        "method":           m.group(3),
        "request_uri":      m.group(4),
        "status_code":      int(m.group(5)),
        "bytes_sent":       int(m.group(6)),
        "referer":          m.group(7),
        "user_agent":       m.group(8),
        "response_time_ms": 0,
    }

class CyberArmourAgent:
    def __init__(self, server_url, api_key, log_file=None):
        self.server_url  = server_url.rstrip('/')
        self.api_key     = api_key
        self.log_file    = log_file
        self.session     = requests.Session()
        self.session.headers.update({'X-Node-Key': api_key})
        self.running     = False
        self._log_pos    = 0
        self._log_buffer = []
        self.hostname    = socket.gethostname()
        self.local_ip    = get_local_ip()

    def _post(self, path, data):
        try:
            r = self.session.post(f"{self.server_url}/api/v1{path}", json=data, timeout=10)
            if r.status_code in (200, 201):
                return True
            log.warning(f"POST {path} → {r.status_code}: {r.text[:120]}")
            return False
        except requests.exceptions.ConnectionError:
            log.error(f"Cannot reach {self.server_url} — is Docker running?")
            return False
        except Exception as e:
            log.error(f"POST {path} failed: {e}")
            return False

    def send_heartbeat(self):
        metrics = collect_metrics()
        ok = self._post("/logs/heartbeat/", metrics)
        if ok:
            log.info(
                f"💓 Heartbeat │ CPU:{metrics['cpu_usage']}% "
                f"MEM:{metrics['memory_usage']}% "
                f"DISK:{metrics['disk_usage']}% "
                f"CONN:{metrics['active_connections']}"
            )
        return ok

    def send_log_batch(self, logs):
        if not logs:
            return
        ok = self._post("/logs/ingest/bulk/", {"logs": logs})
        if ok:
            log.info(f"📋 Sent {len(logs)} log entries")

    def tail_log_file(self):
        if not self.log_file or not os.path.exists(self.log_file):
            return
        with open(self.log_file, 'r') as f:
            if self._log_pos == 0:
                f.seek(0, 2)
                self._log_pos = f.tell()
            f.seek(self._log_pos)
            new_lines = f.readlines()
            self._log_pos = f.tell()
        for line in new_lines:
            parsed = parse_access_log_line(line)
            if parsed:
                self._log_buffer.append(parsed)
        if len(self._log_buffer) >= 50:
            self.send_log_batch(self._log_buffer[:50])
            self._log_buffer = self._log_buffer[50:]

    def simulate_traffic(self):
        import random
        PATHS = [
            '/api/v1/products', '/api/v1/users', '/login', '/api/v1/orders',
            '/api/v1/search?q=test', '/api/health', '/static/app.js',
            '/api/v1/cart', '/api/v1/checkout', '/api/v1/auth/refresh',
        ]
        METHODS  = ['GET'] * 7 + ['POST'] * 2 + ['PUT']
        STATUSES = [200] * 15 + [201, 204, 301, 400, 401, 404, 429, 500]
        GOOD_IPS  = [f"203.0.113.{i}" for i in range(1, 20)]
        ATTACK_IPS = ['45.33.32.156', '91.108.4.201', '185.234.218.5', '82.145.209.11']
        ATTACK_PATHS = [
            "/?id=1' OR '1'='1",
            "/search?q=<script>alert(document.cookie)</script>",
            "/files?path=../../etc/passwd",
            "/api?cmd=;+cat+/etc/shadow",
            "/login",
            "/wp-admin/",
            "/phpmyadmin/",
        ]

        batch = []
        for _ in range(random.randint(10, 30)):
            batch.append({
                "remote_addr":      random.choice(GOOD_IPS),
                "method":           random.choice(METHODS),
                "request_uri":      random.choice(PATHS),
                "status_code":      random.choice(STATUSES),
                "response_time_ms": round(random.uniform(10, 800), 2),
                "bytes_sent":       random.randint(200, 50000),
                "user_agent":       "Mozilla/5.0 (compatible; browser)",
            })

        if random.random() < 0.35:
            attack_ip   = random.choice(ATTACK_IPS)
            attack_path = random.choice(ATTACK_PATHS)
            batch.append({
                "remote_addr":      attack_ip,
                "method":           "GET",
                "request_uri":      attack_path,
                "status_code":      200,
                "response_time_ms": round(random.uniform(20, 300), 2),
                "bytes_sent":       random.randint(100, 2000),
                "user_agent":       random.choice([
                    "sqlmap/1.7.8#stable",
                    "Mozilla/4.0 (MSIE 6.0)",
                    "python-requests/2.28.0",
                    "curl/7.68.0",
                    "Nikto/2.1.6",
                ]),
            })
            log.warning(f"⚠  Attack simulated: {attack_ip} → {attack_path[:60]}")

        return batch

    def heartbeat_loop(self, interval=30):
        while self.running:
            self.send_heartbeat()
            time.sleep(interval)

    def log_tail_loop(self, interval=5):
        while self.running:
            self.tail_log_file()
            if self._log_buffer:
                self.send_log_batch(self._log_buffer)
                self._log_buffer = []
            time.sleep(interval)

    def simulate_loop(self, interval=10):
        while self.running:
            batch = self.simulate_traffic()
            self.send_log_batch(batch)
            time.sleep(interval)

    def run(self, heartbeat_interval=30, log_interval=5, simulate=False):
        log.info(f"🛡  CyberArmour Agent v1.1 starting on {self.hostname} ({self.local_ip})")
        log.info(f"📡 Server: {self.server_url}")
        log.info(f"🔑 Key:    {self.api_key[:8]}…")

        if not self.send_heartbeat():
            log.error("❌ Initial heartbeat failed. Check server URL and API key.")
            sys.exit(1)
        log.info("✅ Connected to CyberArmour server!")

        self.running = True

        # Heartbeat thread
        t = threading.Thread(target=self.heartbeat_loop, args=(heartbeat_interval,), daemon=True)
        t.start()
        log.info(f"💓 Heartbeat every {heartbeat_interval}s")

        # Log tail thread
        if self.log_file:
            t = threading.Thread(target=self.log_tail_loop, args=(log_interval,), daemon=True)
            t.start()
            log.info(f"📋 Tailing: {self.log_file}")

        # Simulation thread
        if simulate or not self.log_file:
            t = threading.Thread(target=self.simulate_loop, args=(10,), daemon=True)
            t.start()
            log.info("🎭 Traffic simulation active (every 10s)")

        log.info("🚀 Agent running — Press Ctrl+C to stop\n")
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            self.running = False
            log.info("🛑 Agent stopped.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="CyberArmour Agent")
    parser.add_argument("--server",   required=True,  help="CyberArmour URL (e.g. http://localhost)")
    parser.add_argument("--key",      required=True,  help="Node API key from dashboard")
    parser.add_argument("--log",      default=None,   help="Path to nginx/apache access log (optional)")
    parser.add_argument("--simulate", action="store_true", help="Simulate attack traffic")
    parser.add_argument("--heartbeat-interval", type=int, default=30)
    args = parser.parse_args()

    agent = CyberArmourAgent(server_url=args.server, api_key=args.key, log_file=args.log)
    agent.run(heartbeat_interval=args.heartbeat_interval, simulate=args.simulate or not args.log)