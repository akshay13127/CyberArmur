# 🛡️ CyberArmor — Complete Setup & Deployment Guide

**Indiana Institute of Technology — Capstone Project**
*Akshay Kumar Wankhade · Namit Gupta · Anusha Ashok*

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT BROWSER                           │
│              React + Recharts + WebSocket                   │
└─────────────────────┬───────────────────────────────────────┘
                      │ HTTP / WSS
┌─────────────────────▼───────────────────────────────────────┐
│                    NGINX (port 80/443)                      │
│         Reverse proxy + rate limiting + SSL                 │
└───────┬─────────────┬────────────────┬───────────────────────┘
        │ /api        │ /ws            │ /static
┌───────▼─────┐ ┌─────▼──────┐  ┌─────▼──────┐
│   Django    │ │  Daphne    │  │  Static    │
│  REST API   │ │  ASGI/WS   │  │  Files     │
│  (Gunicorn) │ │  Channels  │  └────────────┘
└──┬──┬──┬───┘ └────────────┘
   │  │  │
   │  │  └──────────── Elasticsearch (logs search, analytics)
   │  └─────────────── MongoDB (raw HTTP logs, high volume)
   └────────────────── MySQL (users, nodes, threats, alerts)

┌─────────────────────────────────────────────────────────────┐
│                 REDIS (broker + cache)                      │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              CELERY WORKERS                          │   │
│  │  threats (30s) · logs (60s) · alerts · node health  │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐  ┌──────────────┐
│  Your Server │  │  Your Server │   ← Monitored nodes
│  + Agent     │  │  + Agent     │     sending logs via
│  (heartbeat) │  │  (heartbeat) │     X-Node-Key header
└──────────────┘  └──────────────┘
```

---

## Step 1 — Prerequisites

### Required Software
```bash
# Docker & Docker Compose
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Verify
docker --version          # Docker 24+
docker compose version    # Docker Compose 2.x

# Node.js 20+ (for local dev only)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Python 3.12+ (for local dev only)
sudo apt install python3.12 python3.12-venv python3-pip
```

### Minimum Hardware
| Environment  | CPU   | RAM  | Disk  |
|--------------|-------|------|-------|
| Development  | 2 vCPU | 4 GB | 20 GB |
| Production   | 4 vCPU | 8 GB | 100 GB |

---

## Step 2 — Clone & Configure

```bash
# Clone the repository
git clone https://github.com/yourorg/cyberarmor.git
cd cyberarmor

# Copy environment file
cp .env.example .env

# Edit .env — REQUIRED changes:
nano .env
```

### Required .env changes:
```env
# Generate a strong Django secret key (50+ chars):
DJANGO_SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(50))")

# Set strong passwords for all services
MYSQL_PASSWORD=YourStrongPassword123!
MYSQL_ROOT_PASSWORD=YourStrongRootPassword123!
MONGO_PASSWORD=YourStrongMongoPassword123!
ELASTIC_PASSWORD=YourStrongElasticPassword123!
REDIS_PASSWORD=YourStrongRedisPassword123!

# Update REDIS_URL and CELERY_BROKER_URL with your Redis password
REDIS_URL=redis://:YourStrongRedisPassword123!@redis:6379/0
CELERY_BROKER_URL=redis://:YourStrongRedisPassword123!@redis:6379/0
CELERY_RESULT_BACKEND=redis://:YourStrongRedisPassword123!@redis:6379/1

# Email (use Gmail App Password or SendGrid)
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-gmail-app-password
```

---

## Step 3 — Build & Start All Services

```bash
# First-time build (5-10 minutes, downloads all images)
docker compose up --build -d

# Monitor startup (wait until all services are "healthy")
docker compose ps
docker compose logs -f backend

# Expected output when ready:
# cyberarmor_backend    | [INFO] Listening at: http://0.0.0.0:8000
# cyberarmor_celery_worker | [INFO] celery@... ready.
# cyberarmor_elasticsearch | [INFO] started
```

### Service Health Check
```bash
# All services should show "running" or "healthy"
docker compose ps

# Check each service individually:
curl http://localhost/health                              # Nginx → OK
curl http://localhost:8000/api/v1/auth/login/ -X POST   # Django → 400 (missing body = good)
curl -u elastic:YourPassword http://localhost:9200/      # Elasticsearch → JSON
```

---

## Step 4 — Initialize Database & Create Admin

```bash
# Run Django migrations (creates all MySQL tables)
docker compose exec backend python manage.py migrate

# Create superadmin account
docker compose exec backend python manage.py createsuperuser
# Enter: email, username, password

# Collect static files
docker compose exec backend python manage.py collectstatic --noinput

# (Optional) Load demo data for testing
docker compose exec backend python manage.py seed_demo_data
# This creates:
#   - admin@cyberarmor.io / CyberArmor2024!
#   - 5 sample nodes
#   - 120 realistic threat events

# Verify Elasticsearch indices exist
curl -u elastic:YourPassword http://localhost:9200/_cat/indices
```

---

## Step 5 — Access the Platform

| Service           | URL                        | Credentials              |
|-------------------|----------------------------|--------------------------|
| **Dashboard**     | http://localhost           | Your admin account       |
| **Django Admin**  | http://localhost/admin     | Superuser account        |
| **API Docs**      | http://localhost/api/docs  | Public (read-only)       |
| **Kibana**        | http://localhost:5601      | elastic / your-password  |
| **Flower (Tasks)**| http://localhost:5555      | No auth in dev           |
| **Elasticsearch** | http://localhost:9200      | elastic / your-password  |

---

## Step 6 — Connect a Monitored Node (Agent Setup)

### Register a Node in the Dashboard
1. Go to **Nodes** → **Add Node**
2. Fill in: name, IP address, type, location
3. Copy the generated **API Key**

### Install the Agent on Your Server

**Option A: Simple Python Agent (included)**
```bash
# On the server you want to monitor:
pip install requests psutil

# Download the agent
curl -o cyberarmor-agent.py https://cyberarmor.yourdomain.com/agent/cyberarmor-agent.py

# Run it
API_KEY="your-node-api-key" \
CYBERARMOR_URL="http://your-cyberarmor-host" \
python3 cyberarmor-agent.py
```

**Option B: Send logs directly from Nginx**
```nginx
# Add to your Nginx config:
location / {
    # ... existing config ...

    # Log to CyberArmor via access log + log shipping
    access_log /var/log/nginx/access.log main;
}
```

**Option C: cURL test**
```bash
# Test log ingestion directly
curl -X POST http://localhost/api/v1/logs/ingest/ \
  -H "X-Node-Key: YOUR_NODE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "remote_addr": "1.2.3.4",
    "method": "GET",
    "request_uri": "/?id=1 UNION SELECT * FROM users--",
    "status_code": 200,
    "response_time_ms": 45,
    "user_agent": "sqlmap/1.7"
  }'

# Within 30 seconds, check Threats page — SQL injection should appear!
```

**Option D: Bulk heartbeat test**
```bash
curl -X POST http://localhost/api/v1/logs/heartbeat/ \
  -H "X-Node-Key: YOUR_NODE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "cpu_usage": 45.2,
    "memory_usage": 67.8,
    "disk_usage": 23.1,
    "network_in_bytes": 1048576,
    "network_out_bytes": 524288,
    "active_connections": 42
  }'
```

---

## Step 7 — Test Threat Detection

```bash
# Test each attack type

# 1. SQL Injection
curl -X POST http://localhost/api/v1/logs/ingest/ \
  -H "X-Node-Key: YOUR_KEY" -H "Content-Type: application/json" \
  -d '{"remote_addr":"192.168.1.50","method":"GET","request_uri":"/products?id=1 OR 1=1--","status_code":200,"response_time_ms":12}'

# 2. XSS
curl -X POST http://localhost/api/v1/logs/ingest/ \
  -H "X-Node-Key: YOUR_KEY" -H "Content-Type: application/json" \
  -d '{"remote_addr":"10.0.0.99","method":"POST","request_uri":"/search","body":"<script>alert(document.cookie)</script>","status_code":200,"response_time_ms":8}'

# 3. Path Traversal
curl -X POST http://localhost/api/v1/logs/ingest/ \
  -H "X-Node-Key: YOUR_KEY" -H "Content-Type: application/json" \
  -d '{"remote_addr":"172.16.0.5","method":"GET","request_uri":"/files?path=../../../../etc/passwd","status_code":403,"response_time_ms":3}'

# Wait ~30 seconds, then check:
curl http://localhost/api/v1/threats/ \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | python3 -m json.tool
```

---

## Step 8 — Configure Email Alerts

```bash
# Test email configuration
docker compose exec backend python manage.py shell
>>> from django.core.mail import send_mail
>>> send_mail('CyberArmor Test', 'Email working!', 'from@example.com', ['to@example.com'])
```

In the Dashboard:
1. Go to **Alerts** → **Alert Rules** → **New Rule**
2. Set: Condition = "Severity ≥ high", Recipients = your email
3. Click **Create Rule**

Next time a HIGH or CRITICAL threat is detected, you'll receive an email within seconds.

---

## Step 9 — Production Deployment

### AWS EC2 Deployment
```bash
# 1. Launch EC2 instance (t3.medium or larger)
# 2. Install Docker (see Step 1)
# 3. Clone and configure (Steps 2-4)
# 4. Open ports in Security Group:
#    - 80 (HTTP)
#    - 443 (HTTPS)
#    - 22 (SSH)

# 5. Set your domain
echo "DJANGO_ALLOWED_HOSTS=cyberarmor.yourdomain.com,your-ec2-ip" >> .env
echo "DJANGO_DEBUG=False" >> .env

# 6. Add SSL with Let's Encrypt
sudo apt install certbot
sudo certbot certonly --standalone -d cyberarmor.yourdomain.com

# 7. Deploy
docker compose up -d
```

### Use Managed Services (Recommended for Production)
```env
# Replace MySQL container with AWS RDS:
MYSQL_HOST=your-rds-endpoint.region.rds.amazonaws.com

# Replace MongoDB with MongoDB Atlas:
MONGO_HOST=cluster0.xxxxx.mongodb.net

# Replace Elasticsearch with AWS OpenSearch:
ELASTIC_HOST=https://your-domain.region.es.amazonaws.com

# Replace Redis with AWS ElastiCache:
REDIS_URL=rediss://your-cluster.cache.amazonaws.com:6380
```

---

## Development Commands

```bash
# Local backend development (without Docker)
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env  # edit with local settings
python manage.py runserver

# Local frontend development
cd frontend
npm install
npm run dev   # runs on http://localhost:5173

# Run tests
docker compose exec backend python manage.py test apps/

# View Celery task logs
docker compose logs -f celery_worker

# Django shell
docker compose exec backend python manage.py shell

# Force-run threat detection now (don't wait 30s)
docker compose exec backend python manage.py shell
>>> from apps.threats.tasks import run_threat_detection
>>> run_threat_detection.delay()

# Restart just the backend (after code changes)
docker compose restart backend celery_worker

# View all logs
docker compose logs -f

# Stop everything
docker compose down

# Stop and delete all data (careful!)
docker compose down -v
```

---

## API Reference

### Authentication
```bash
# Login
POST /api/v1/auth/login/
{"email": "admin@cyberarmor.io", "password": "CyberArmor2024!"}
→ {"access": "...", "refresh": "...", "user": {...}}

# Use token
GET /api/v1/threats/
Authorization: Bearer <access_token>
```

### Key Endpoints
| Method | Endpoint                       | Description                     |
|--------|--------------------------------|---------------------------------|
| POST   | /api/v1/auth/login/            | Get JWT tokens                  |
| GET    | /api/v1/dashboard/summary/     | Live KPI stats                  |
| GET    | /api/v1/dashboard/traffic/     | Traffic chart data              |
| GET    | /api/v1/threats/               | List threats (filterable)       |
| GET    | /api/v1/threats/summary/       | Aggregated threat stats         |
| GET    | /api/v1/threats/timeline/      | Hourly threat counts            |
| POST   | /api/v1/threats/rules/         | Create detection rule           |
| GET    | /api/v1/nodes/                 | List nodes                      |
| POST   | /api/v1/nodes/create/          | Register new node               |
| POST   | /api/v1/logs/ingest/           | Ingest single log (agent)       |
| POST   | /api/v1/logs/ingest/bulk/      | Bulk ingest logs (agent)        |
| POST   | /api/v1/logs/heartbeat/        | Agent heartbeat + metrics       |
| GET    | /api/v1/logs/query/            | Query raw logs                  |
| GET    | /api/v1/alerts/                | Alert history                   |
| GET    | /api/v1/alerts/rules/          | Alert rules                     |
| WS     | /ws/dashboard/                 | Live dashboard feed             |
| WS     | /ws/threats/                   | Live threat stream              |
| WS     | /ws/alerts/                    | Live alert notifications        |

---

## Troubleshooting

```bash
# Backend won't start — check logs
docker compose logs backend

# MySQL connection refused
docker compose logs mysql
docker compose exec mysql mysqladmin ping -u root -p

# Elasticsearch unhealthy
docker compose logs elasticsearch
# Usually needs more memory — add to .env:
# ES_JAVA_OPTS=-Xms256m -Xmx256m

# Celery tasks not running
docker compose logs celery_worker
docker compose restart celery_worker

# Frontend not loading (blank page)
docker compose logs frontend
docker compose logs nginx

# Reset everything and start fresh
docker compose down -v
docker compose up --build -d
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py seed_demo_data
```

---

## Technology Stack Summary

| Layer         | Technology              | Purpose                                    |
|---------------|-------------------------|--------------------------------------------|
| Frontend      | React 18 + TypeScript   | SPA dashboard                              |
| UI Library    | Recharts + Tailwind CSS | Charts and styling                         |
| State         | Zustand + TanStack Query| Client state + server caching              |
| Real-time     | WebSocket (Channels)    | Live threat feed                           |
| Backend       | Django 5 + DRF          | REST API                                   |
| Auth          | JWT (SimpleJWT)         | Stateless authentication                   |
| WebSocket     | Django Channels + Daphne| ASGI WebSocket server                      |
| Task Queue    | Celery + Redis          | Async tasks, cron jobs, email alerts       |
| Task Monitor  | Flower                  | Celery task visibility                     |
| Primary DB    | MySQL 8                 | Users, nodes, threats, rules               |
| Log Store     | MongoDB 7               | Raw HTTP logs (high volume, flexible schema)|
| Search Engine | Elasticsearch 8         | Full-text search, analytics                |
| Cache/Broker  | Redis 7                 | Celery broker + API caching                |
| Proxy         | Nginx                   | Reverse proxy, rate limiting, SSL          |
| Container     | Docker + Compose        | Orchestration                              |
