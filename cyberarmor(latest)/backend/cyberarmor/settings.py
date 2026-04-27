"""
CyberArmor Django Settings
Supports: MySQL (relational), MongoDB (logs), Elasticsearch (search/analytics), Redis (cache/celery)
"""

import os
from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

# ── Security ────────────────────────────────────────────────────────
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "dev-key-change-in-prod")
DEBUG = os.environ.get("DJANGO_DEBUG", "False") == "True"
ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")

# ── Applications ─────────────────────────────────────────────────────
INSTALLED_APPS = [
    'cyberarmor.apps.CyberarmorConfig',
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third party
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "django_filters",
    "drf_spectacular",
    "channels",
    "django_celery_beat",
    "django_celery_results",
    "django_elasticsearch_dsl",
    # CyberArmor apps
    "apps.accounts",
    "apps.dashboard",
    "apps.threats",
    "apps.alerts",
    "apps.nodes",
    "apps.logs",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "apps.accounts.middleware.JWTAuthMiddleware",
]

ROOT_URLCONF = "cyberarmor.urls"
WSGI_APPLICATION = "cyberarmor.wsgi.application"
ASGI_APPLICATION = "cyberarmor.asgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.template.context_processors.static",
                "django.template.context_processors.media",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# ── Databases ────────────────────────────────────────────────────────
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.mysql",
        "NAME": os.environ.get("MYSQL_DATABASE", "cyberarmor"),
        "USER": os.environ.get("MYSQL_USER", "cyberarmor_user"),
        "PASSWORD": os.environ.get("MYSQL_PASSWORD", ""),
        "HOST": os.environ.get("MYSQL_HOST", "localhost"),
        "PORT": os.environ.get("MYSQL_PORT", "3306"),
        "OPTIONS": {
            "charset": "utf8mb4",
            "init_command": "SET sql_mode='STRICT_TRANS_TABLES'",
        },
    }
}

# MongoDB connection (for raw logs storage)
MONGODB_SETTINGS = {
    "host": os.environ.get("MONGO_HOST", "localhost"),
    "port": int(os.environ.get("MONGO_PORT", 27017)),
    "username": os.environ.get("MONGO_USERNAME", ""),
    "password": os.environ.get("MONGO_PASSWORD", ""),
    "db": os.environ.get("MONGO_DATABASE", "cyberarmor_logs"),
    "authentication_source": "admin",
}

# ── Elasticsearch ─────────────────────────────────────────────────────
ELASTICSEARCH_DSL = {
    "default": {
        "hosts": os.environ.get("ELASTIC_HOST", "http://localhost:9200"),
        "http_auth": (
            os.environ.get("ELASTIC_USERNAME", "cyberarmr"),
            os.environ.get("ELASTIC_PASSWORD", ""),
        ),
    }
}

ELASTICSEARCH_INDEX_NAMES = {
    "apps.logs.documents": "cyberarmor-logs",
    "apps.threats.documents": "cyberarmor-threats",
}

# ── Redis & Cache ─────────────────────────────────────────────────────
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": REDIS_URL,
        # "OPTIONS": {
        #     "CLIENT_CLASS": "django_redis.client.DefaultClient",
        # },
        "TIMEOUT": 300,
    }
}

# ── Celery ────────────────────────────────────────────────────────────
CELERY_BROKER_URL = os.environ.get("CELERY_BROKER_URL", REDIS_URL)
CELERY_RESULT_BACKEND = os.environ.get("CELERY_RESULT_BACKEND", REDIS_URL)
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = "UTC"
CELERY_BEAT_SCHEDULER = "django_celery_beat.schedulers:DatabaseScheduler"
CELERY_TASK_ROUTES = {
    "apps.alerts.tasks.*": {"queue": "alerts"},
    "apps.logs.tasks.*": {"queue": "logs"},
    "apps.threats.tasks.*": {"queue": "threats"},
}
CELERY_BEAT_SCHEDULE = {
    "aggregate-traffic-stats": {
        "task": "apps.logs.tasks.aggregate_traffic_stats",
        "schedule": 60.0,  # every minute
    },
    "run-threat-detection": {
        "task": "apps.threats.tasks.run_threat_detection",
        "schedule": 30.0,  # every 30 seconds
    },
    "cleanup-old-logs": {
        "task": "apps.logs.tasks.cleanup_old_logs",
        "schedule": 86400.0,  # daily
    },
    "send-daily-report": {
        "task": "apps.alerts.tasks.send_daily_security_report",
        "schedule": 86400.0,
    },
    "node-health-check": {
        "task": "apps.nodes.tasks.check_node_health",
        "schedule": 120.0,  # every 2 minutes
    },
}

# ── Django Channels (WebSocket) ───────────────────────────────────────
CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        "CONFIG": {
            "hosts": [REDIS_URL],
            "capacity": 1500,
            "expiry": 10,
        },
    }
}

# ── REST Framework ────────────────────────────────────────────────────
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
    "DEFAULT_FILTER_BACKENDS": (
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ),
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 50,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "100/day",
        "user": "1000/hour",
    },
}

# ── JWT ───────────────────────────────────────────────────────────────
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(
        minutes=int(os.environ.get("JWT_ACCESS_TOKEN_LIFETIME_MINUTES", 60))
    ),
    "REFRESH_TOKEN_LIFETIME": timedelta(
        days=int(os.environ.get("JWT_REFRESH_TOKEN_LIFETIME_DAYS", 7))
    ),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

# ── CORS ──────────────────────────────────────────────────────────────
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
]
CORS_ALLOW_CREDENTIALS = True

# ── Email ─────────────────────────────────────────────────────────────
EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = os.environ.get("EMAIL_HOST", "smtp.gmail.com")
EMAIL_PORT = int(os.environ.get("EMAIL_PORT", 587))
EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = os.environ.get("EMAIL_USE_TLS", "True") == "True"
DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL", "CyberArmor <alerts@cyberarmor.io>")

# ── Static & Media ────────────────────────────────────────────────────
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

# ── Auth ──────────────────────────────────────────────────────────────
AUTH_USER_MODEL = "accounts.User"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# ── Internationalization ──────────────────────────────────────────────
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ── API Docs ──────────────────────────────────────────────────────────
SPECTACULAR_SETTINGS = {
    "TITLE": "CyberArmor API",
    "DESCRIPTION": "Cybersecurity Monitoring & Threat Detection Platform",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
}

# ── Logging ───────────────────────────────────────────────────────────
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "verbose": {
            "format": "{levelname} {asctime} {module} {process:d} {thread:d} {message}",
            "style": "{",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "verbose",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": "INFO",
    },
    "loggers": {
        "django": {"handlers": ["console"], "level": "INFO", "propagate": False},
        "cyberarmor": {"handlers": ["console"], "level": "DEBUG", "propagate": False},
    },
}

# ── CyberArmor Custom Settings ────────────────────────────────────────
CYBERARMOR = {
    "THREAT_DETECTION": {
        "SQL_INJECTION_PATTERNS": [
            r"(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION)\b)",
            r"(--|;|\/\*|\*\/|xp_)",
            r"(\bOR\b.*=.*\bOR\b)",
        ],
        "XSS_PATTERNS": [
            r"<script[^>]*>",
            r"javascript:",
            r"on\w+\s*=",
        ],
        "BRUTE_FORCE_THRESHOLD": 10,       # failed logins per minute
        "DDOS_THRESHOLD": 1000,            # requests per minute per IP
        "ANOMALY_SCORE_THRESHOLD": 0.75,   # ML anomaly score
    },
    "ALERT_SEVERITY_LEVELS": ["info", "low", "medium", "high", "critical"],
    "LOG_RETENTION_DAYS": 90,
    "MAX_NODES_PER_USER": 50,
}

