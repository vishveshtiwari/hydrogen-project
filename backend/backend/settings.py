import os
from pathlib import Path
from datetime import timedelta

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-key")
DEBUG = os.environ.get("DEBUG", "True").lower() == "true"
ALLOWED_HOSTS = [host.strip() for host in os.environ.get("ALLOWED_HOSTS", "127.0.0.1,localhost").split(",")]

# Zitadel OAuth2 Configuration
ZITADEL_ISSUER = os.environ.get("ZITADEL_ISSUER", "")  # e.g., "https://your-instance.zitadel.cloud"
ZITADEL_CLIENT_ID = os.environ.get("ZITADEL_CLIENT_ID", "")
ZITADEL_AUTH_TOKEN = os.environ.get("ZITADEL_AUTH_TOKEN", "")  # Service account token for introspection

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "corsheaders",
    "accounts",
    "pemsimulation",
    "alkalinesimulation",
    "ghcisimulations",
    "costanalysis",
    'solidoxidesimulations',
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "backend.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


WSGI_APPLICATION = "backend.wsgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": "hydrogen",
        "USER": "postgres",
        "PASSWORD": "Hydrogen",
        "HOST": "localhost",
        "PORT": "5433",
    }
}

AUTH_USER_MODEL = "accounts.CustomUser"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",  # Primary authentication (email/password)
        # "accounts.authentication.ZitadelAuthentication",  # Zitadel authentication (disabled by default)
        # Uncomment the line above and comment out JWTAuthentication to enable Zitadel as primary
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=60),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "AUTH_HEADER_TYPES": ("Bearer",),
}

# CORS (adjust origins as needed)
CORS_ALLOWED_ORIGINS = [
    "https://hdatastaging.towerfusion.com",
    "http://localhost:5173",
    "http://localhost:3000",
]

STATIC_URL = "/static/"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'console': {
            'level': 'DEBUG',
            'class': 'logging.StreamHandler',
        },
    },
    'loggers': {
        'pemsimulation': {
            'handlers': ['console'],
            'level': 'DEBUG',
            'propagate': True,
        },
        'costanalysis': {
            'handlers': ['console'],
            'level': 'DEBUG',
            'propagate': True,
        },
        'ghcisimulations': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': True,
        },
    },
}
