import os
import posixpath  # always uses "/" - perfect for S3
from typing import Optional

import boto3
from botocore.exceptions import ClientError
from django.conf import settings
from storages.backends.s3boto3 import S3Boto3Storage


class StaticRootS3Boto3Storage(S3Boto3Storage):
    location = "static"
    default_acl = "private"
    file_overwrite = False
    custom_domain = False
    querystring_expire = getattr(settings, "AWS_QUERYSTRING_EXPIRE", 86400)


class MediaRootS3Boto3Storage(S3Boto3Storage):
    location = "media"
    file_overwrite = False
    default_acl = "private"
    custom_domain = False
    querystring_expire = getattr(settings, "AWS_QUERYSTRING_EXPIRE", 86400)


def _get_s3_client() -> boto3.client:
    """
    Return an S3 client using credentials from Django settings.
    Falls back to environment variables if settings are not provided.
    """
    # Get credentials from settings or environment
    access_key = getattr(settings, "AWS_ACCESS_KEY_ID", None) or os.getenv(
        "AWS_ACCESS_KEY_ID",
    )
    secret_key = getattr(settings, "AWS_SECRET_ACCESS_KEY", None) or os.getenv(
        "AWS_SECRET_ACCESS_KEY",
    )

    # Get region from settings or environment
    region = (
        getattr(settings, "AWS_S3_REGION_NAME", None)
        or os.getenv("AWS_REGION")  # EB sets this automatically
        or os.getenv("AWS_DEFAULT_REGION")  # fallback
    )

    # Create session with credentials
    session = boto3.Session(
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
    )

    return session.client("s3", region_name=region)


def generate_presigned_url(
    s3_key: str,
    expiration: int = getattr(settings, "AWS_QUERYSTRING_EXPIRE", 86400),
) -> str | None:
    """
    Build a GET presigned URL for <bucket>/<s3_key> that is valid for
    ``expiration`` seconds.

    No access key/secret are read from Django settings - the IAM role
    attached to the Elastic Beanstalk EC2 instance is used instead.
    """
    bucket = settings.AWS_STORAGE_BUCKET_NAME
    if not bucket:
        raise ValueError(
            "No S3 bucket name found. "
            "Define AWS_STORAGE_BUCKET_NAME in the environment (or pass bucket_name).",
        )

    s3 = _get_s3_client()

    try:
        return s3.generate_presigned_url(
            "get_object",
            Params={"Bucket": bucket, "Key": s3_key},
            ExpiresIn=expiration,
        )
    except ClientError as exc:
        print(f"[generate_presigned_url] failed for {s3_key}: {exc}")
        return None


def _build_s3_key(field_file) -> str:
    """
    Return the real S3 object key for a FileField in an S3Boto3Storage.
    Handles the storage `location` prefix and avoids accidental "//".
    """
    location = (field_file.storage.location or "").strip("/")  # "media"
    name = field_file.name  # "uploads/foo.png"

    return posixpath.join(location, name) if location else name
