from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from rest_framework.exceptions import PermissionDenied
from rest_framework.exceptions import ValidationError


def validate_subscription_not_suspended(subscription):
    if subscription.suspension_applied_at:
        raise ValidationError(
            {
                "detail": _("Subscription is already suspended."),
            },
        )


def validate_subscription_without_scheduled_suspension(subscription):
    if subscription.suspension_scheduled_to:
        raise ValidationError(
            {
                "detail": _("Subscription already has a scheduled suspension."),
            },
        )


def validate_subscription_not_expired(subscription):
    if subscription.valid_until and subscription.valid_until < timezone.now():
        raise PermissionDenied(
            {
                "detail": _("Subscription has expired."),
            },
        )


def validate_subscription_user_quota_count(company):
    if (
        company.active_subscription.is_user_quota_limited
        and company.active_subscription.user_quota_count
        <= (
            company.invites.filter(user=None).count()
            + company.members.filter(is_active=True).count()
        )
    ):
        raise PermissionDenied(
            {
                "detail": _("Reached maximum number of users for your plan."),
            },
        )


def validate_subscription_contract_quota_count(company):
    if (
        company.active_subscription.is_contract_quota_limited
        and company.active_subscription.contract_quota_count
        <= company.contracts.filter(
            created_at__year=timezone.now().year,
            created_at__month=timezone.now().month,
        ).count()
    ):
        raise PermissionDenied(
            {
                "detail": _("Reached maximum number of contracts for your plan."),
            },
        )


def validate_subscription_storage_usage_quota(company, new_file_size_megabytes):
    if (
        company.active_subscription.is_storage_usage_quota_limited
        and company.active_subscription.storage_usage_quota_megabytes
        <= (company.storage_usage_megabytes + new_file_size_megabytes)
    ):
        raise PermissionDenied(
            {
                "detail": _("Reached maximum storage usage for your plan."),
            },
        )
