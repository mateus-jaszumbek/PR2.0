from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from django.db.models import Q
from django.utils.translation import gettext as _
from rest_framework.exceptions import ValidationError

from portalderepasse.plans.models import PlanPricing
from portalderepasse.users.models import Permission
from portalderepasse.users.models import RegistrationInvite

User = get_user_model()


def validate_non_staff_permissions(permissions):
    if any(permission.is_staff_permission for permission in permissions):
        raise ValidationError(
            {"detail": _("You can not add staff permissions to users or groups.")},
        )


def validate_company_groups(groups, company):
    if any(not group.company == company for group in groups):
        raise ValidationError(
            {"detail": _("You can not use groups from others companies.")},
        )


def validate_non_existing_user(email, phone, cpf):
    try:
        user = User.objects.get(
            Q(email=email)
            | Q(Q(phone__isnull=False) & Q(phone=phone))
            | Q(Q(cpf__isnull=False) & Q(cpf=cpf)),
        )

        if user.email == email:
            msg = _("User with this email already exists.")
        elif phone and user.phone == phone:
            msg = _("User with this phone already exists.")
        else:
            msg = _("User with this CPF already exists.")
        raise ValidationError({"detail": msg})
    except User.DoesNotExist:
        pass


def validate_non_existing_registration_invite(email, phone):
    try:
        invite = RegistrationInvite.objects.filter(
            Q(email=email) | Q(Q(phone__isnull=False) & Q(phone=phone)),
        ).get()

        if invite.email == email:
            msg = _("Registration invite with this email already exists.")
        else:
            msg = _("Registration invite with this phone already exists.")
        raise ValidationError({"detail": msg})
    except RegistrationInvite.DoesNotExist:
        pass


def validate_email_already_verified(user):
    if user.verified_email:
        raise ValidationError({"detail": _("You have already verified your email.")})


def validate_non_existing_company_group(company, group_name):
    if company.permission_groups.filter(name=group_name).exists():
        raise ValidationError(
            {"detail": _("This company already has a group with this name.")},
        )


def validate_existing_plan_pricing(plan, interval):
    try:
        PlanPricing.objects.get(plan=plan, billing_interval=interval)
    except PlanPricing.DoesNotExist:
        raise ValidationError(
            {"detail": _("Plan pricing with this billing interval does not exist.")},
        )


def ensure_user_permission_consistency(attrs):
    """
    Ensure users with at least one permission for a content type
    elso has view permission for this content type
    """
    permissions_content_type = ContentType.objects.filter(
        permissions__in=attrs.get("user_permissions", []),
    )
    for content_type in permissions_content_type:
        permission_codename = f"view_{content_type.model}"
        if not any(
            permission
            for permission in attrs["user_permissions"]
            if permission.codename == permission_codename
        ):
            attrs["user_permissions"].append(
                Permission.objects.get(
                    content_type=content_type,
                    codename=permission_codename,
                ),
            )


def ensure_group_permission_consistency(attrs):
    """
    Ensure groups with at least one permission for a content type
    elso has view permission for this content type
    """
    permissions_content_type = ContentType.objects.filter(
        permissions__in=attrs.get("permissions", []),
    )
    for content_type in permissions_content_type:
        permission_codename = f"view_{content_type.model}"
        if not any(
            permission
            for permission in attrs["permissions"]
            if permission.codename == permission_codename
        ):
            attrs["permissions"].append(
                Permission.objects.get(
                    content_type=content_type,
                    codename=permission_codename,
                ),
            )
