# ruff: noqa: E501
import logging

import sentry_sdk
from sentry_sdk.integrations.django import DjangoIntegration
from sentry_sdk.integrations.logging import LoggingIntegration
from sentry_sdk.integrations.redis import RedisIntegration

from portalderepasse.utils.s3_storages import MediaRootS3Boto3Storage
from portalderepasse.utils.s3_storages import StaticRootS3Boto3Storage

from .base import *  # noqa: F403
from .base import DATABASES
from .base import INSTALLED_APPS
from .base import SPECTACULAR_SETTINGS
from .base import env

# GENERAL
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#secret-key
SECRET_KEY = env("DJANGO_SECRET_KEY")
# https://docs.djangoproject.com/en/dev/ref/settings/#allowed-hosts
INITIAL_ALLOWED_HOSTS = [
    ".portalderepasse.com.br",
    "speed.cloudflare.com",
    ".elb.amazonaws.com",
    ".sa-east-1.elb.amazonaws.com",
    ".us-east-1.elb.amazonaws.com",
    "54.232.43.219",
    "54.233.196.222",
    "54.233.150.49",
    "54.233.113.159",
    "54.94.136.190",
    "54.232.218.192",
    "54.232.30.4",
    "54.232.112.170",
    "18.230.12.48",
    "18.231.47.185",
]

# Add IP addresses for 172.16.1.x -- application subnet (Portal de Repasse 2.0 - Dev)
INITIAL_ALLOWED_HOSTS.extend(
    [f"172.16.1.{i}" for i in range(1, 255)],
)

# Add IP addresses for 172.16.2.x -- application subnet (Portal de Repasse 2.0 - Dev)
INITIAL_ALLOWED_HOSTS.extend(
    [f"172.16.2.{i}" for i in range(1, 255)],
)

# Add IP addresses for 172.16.3.x -- application subnet (Portal de Repasse 2.0 - Dev)
INITIAL_ALLOWED_HOSTS.extend(
    [f"172.16.3.{i}" for i in range(1, 255)],
)

# Add IP addresses for 172.16.1.x -- application subnet (Portal de Repasse 2.0 - Prod)
INITIAL_ALLOWED_HOSTS.extend(
    [f"172.116.1.{i}" for i in range(1, 255)],
)

# Add IP addresses for 172.16.2.x -- application subnet (Portal de Repasse 2.0 - Prod)
INITIAL_ALLOWED_HOSTS.extend(
    [f"172.116.2.{i}" for i in range(1, 255)],
)

# Add IP addresses for 172.16.3.x -- application subnet (Portal de Repasse 2.0 - Prod)
INITIAL_ALLOWED_HOSTS.extend(
    [f"172.116.3.{i}" for i in range(1, 255)],
)

ALLOWED_HOSTS = env.list(
    "DJANGO_ALLOWED_HOSTS",
    default=INITIAL_ALLOWED_HOSTS,
)

# DATABASES
# ------------------------------------------------------------------------------
# The lifetime of a database connection, as an integer of seconds.
# Use 0 to close database connections at the end of each request
DATABASES["default"]["CONN_MAX_AGE"] = env.int("CONN_MAX_AGE", default=0)

# CACHES
# ------------------------------------------------------------------------------
# TODO: PoC with dynamoDB
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "",
    },
}


# SECURITY
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#secure-proxy-ssl-header
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
# https://docs.djangoproject.com/en/dev/ref/settings/#secure-ssl-redirect
SECURE_SSL_REDIRECT = env.bool("DJANGO_SECURE_SSL_REDIRECT", default=True)
# https://docs.djangoproject.com/en/dev/ref/settings/#session-cookie-secure
SESSION_COOKIE_SECURE = True
# https://docs.djangoproject.com/en/dev/ref/settings/#csrf-cookie-secure
CSRF_COOKIE_SECURE = True
# https://docs.djangoproject.com/en/dev/topics/security/#ssl-https
# https://docs.djangoproject.com/en/dev/ref/settings/#secure-hsts-seconds
# TODO: set this to 60 seconds first and then to 518400 once you prove the former works
SECURE_HSTS_SECONDS = 60
# https://docs.djangoproject.com/en/dev/ref/settings/#secure-hsts-include-subdomains
SECURE_HSTS_INCLUDE_SUBDOMAINS = env.bool(
    "DJANGO_SECURE_HSTS_INCLUDE_SUBDOMAINS",
    default=True,
)
# https://docs.djangoproject.com/en/dev/ref/settings/#secure-hsts-preload
SECURE_HSTS_PRELOAD = env.bool("DJANGO_SECURE_HSTS_PRELOAD", default=True)
# https://docs.djangoproject.com/en/dev/ref/middleware/#x-content-type-options-nosniff
SECURE_CONTENT_TYPE_NOSNIFF = env.bool(
    "DJANGO_SECURE_CONTENT_TYPE_NOSNIFF",
    default=True,
)


# https://django-storages.readthedocs.io/en/latest/backends/amazon-S3.html#settings
AWS_STORAGE_BUCKET_NAME = env("DJANGO_AWS_STORAGE_BUCKET_NAME")
# https://django-storages.readthedocs.io/en/latest/backends/amazon-S3.html#settings
AWS_QUERYSTRING_EXPIRE = env.int("AWS_QUERYSTRING_EXPIRE", default=86400)
AWS_QUERYSTRING_AUTH = env.int("AWS_QUERYSTRING_AUTH", default=True)
# DO NOT change these unless you know what you're doing.
_AWS_EXPIRY = 60 * 60 * 24 * 7
# https://django-storages.readthedocs.io/en/latest/backends/amazon-S3.html#settings
AWS_S3_OBJECT_PARAMETERS = {
    "CacheControl": f"max-age={_AWS_EXPIRY}, s-maxage={_AWS_EXPIRY}, must-revalidate",
}
# https://django-storages.readthedocs.io/en/latest/backends/amazon-S3.html#settings
AWS_S3_MAX_MEMORY_SIZE = env.int(
    "DJANGO_AWS_S3_MAX_MEMORY_SIZE",
    default=100_000_000,  # 100MB
)
# https://django-storages.readthedocs.io/en/latest/backends/amazon-S3.html#settings
AWS_S3_REGION_NAME = env("DJANGO_AWS_S3_REGION_NAME", default="us-east-1")
# https://django-storages.readthedocs.io/en/latest/backends/amazon-S3.html#cloudfront
AWS_S3_CUSTOM_DOMAIN = env("DJANGO_AWS_S3_CUSTOM_DOMAIN", default=None)
aws_s3_domain = AWS_S3_CUSTOM_DOMAIN or f"{AWS_STORAGE_BUCKET_NAME}.s3.amazonaws.com"

# STATIC & MEDIA
# ------------------------
STATICFILES_STORAGE = "portalderepasse.utils.s3_storages.StaticRootS3Boto3Storage"
STORAGES = {
    "default": {
        "BACKEND": "portalderepasse.utils.s3_storages.MediaRootS3Boto3Storage",
    },
    "staticfiles": {
        "BACKEND": STATICFILES_STORAGE,
    },
}
MEDIA_URL = f"https://{aws_s3_domain}/media/"
COLLECTFASTA_STRATEGY = "collectfasta.strategies.boto3.Boto3Strategy"
STATIC_URL = f"https://{aws_s3_domain}/static/"

# EMAIL
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#default-from-email
DEFAULT_FROM_EMAIL = env(
    "DJANGO_DEFAULT_FROM_EMAIL",
    default="Portal de Repasse <noreply@email.portalderepasse.com.br>",
)
# https://docs.djangoproject.com/en/dev/ref/settings/#server-email
SERVER_EMAIL = env("DJANGO_SERVER_EMAIL", default=DEFAULT_FROM_EMAIL)
# https://docs.djangoproject.com/en/dev/ref/settings/#email-subject-prefix
EMAIL_SUBJECT_PREFIX = env(
    "DJANGO_EMAIL_SUBJECT_PREFIX",
    default="[Portal de Repasse] ",
)
ACCOUNT_EMAIL_SUBJECT_PREFIX = EMAIL_SUBJECT_PREFIX

# ADMIN
# ------------------------------------------------------------------------------
# Django Admin URL regex.
ADMIN_URL = env("DJANGO_ADMIN_URL")

# Anymail
# ------------------------------------------------------------------------------
# https://anymail.readthedocs.io/en/stable/installation/#installing-anymail
INSTALLED_APPS += ["anymail"]
# https://docs.djangoproject.com/en/dev/ref/settings/#email-backend
# https://anymail.readthedocs.io/en/stable/installation/#anymail-settings-reference
# https://anymail.readthedocs.io/en/stable/esps/amazon_ses/
ANYMAIL = {
    "AMAZON_SES_MESSAGE_TAG_NAME": "Portal de Repasse API",
    "AMAZON_SES_CLIENT_PARAMS": {
        "region_name": env("DJANGO_AWS_SES_REGION_NAME", default="us-east-1"),
        "config": {
            "connect_timeout": 30,
            "read_timeout": 30,
        },
    },
}

# Collectfasta
# ------------------------------------------------------------------------------
# https://github.com/jasongi/collectfasta#installation
INSTALLED_APPS = ["collectfasta", *INSTALLED_APPS]

# LOGGING
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#logging
# See https://docs.djangoproject.com/en/dev/topics/logging for
# more details on how to customize your logging configuration.

LOGGING = {
    "version": 1,
    "disable_existing_loggers": env.bool("DJANGO_DISABLE_EXISTING_LOGS", default=False),
    "formatters": {
        "verbose": {
            "format": "%(levelname)s %(asctime)s %(module)s %(process)d %(thread)d %(message)s",
        },
    },
    "handlers": {
        "console": {
            "level": "DEBUG",
            "class": "logging.StreamHandler",
            "formatter": "verbose",
        },
        "requestlogs_to_file": {
            "level": "INFO",
            "class": "logging.StreamHandler",
        },
    },
    "root": {"level": "INFO", "handlers": ["console"]},
    "loggers": {
        "django.db.backends": {
            "level": "ERROR",
            "handlers": ["console"],
            "propagate": False,
        },
        "loggers": {
            "requestlogs": {
                "handlers": ["requestlogs_to_file"],
                "level": "INFO",
                "propagate": False,
            },
        },
        # Errors logged by the SDK itself
        "sentry_sdk": {"level": "ERROR", "handlers": ["console"], "propagate": False},
        "django.security.DisallowedHost": {
            "level": "ERROR",
            "handlers": ["console"],
            "propagate": False,
        },
    },
}

# Sentry
# ------------------------------------------------------------------------------
SENTRY_DSN = env("SENTRY_DSN")
SENTRY_LOG_LEVEL = env.int("DJANGO_SENTRY_LOG_LEVEL", logging.INFO)

sentry_logging = LoggingIntegration(
    level=SENTRY_LOG_LEVEL,  # Capture info and above as breadcrumbs
    event_level=logging.ERROR,  # Send errors as events
)
integrations = [sentry_logging, DjangoIntegration(), RedisIntegration()]
sentry_sdk.init(
    dsn=SENTRY_DSN,
    integrations=integrations,
    environment=env("SENTRY_ENVIRONMENT", default="production"),
    traces_sample_rate=env.float("SENTRY_TRACES_SAMPLE_RATE", default=0.0),
)

# django-rest-framework
# -------------------------------------------------------------------------------
# Tools that generate code samples can use SERVERS to point to the correct domain
SPECTACULAR_SETTINGS["SERVERS"] = [
    {"url": "https://api.portalderepasse.com.br", "description": "Production server"},
    {"url": "https://api-dev.portalderepasse.com.br", "description": "Dev server"},
    {
        "url": "https://api-staging.portalderepasse.com.br",
        "description": "Staging server",
    },
]
# Your stuff...
# ------------------------------------------------------------------------------
