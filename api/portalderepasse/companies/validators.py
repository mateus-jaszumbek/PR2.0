from django.contrib.contenttypes.models import ContentType
from django.db.models import Q
from django.utils.translation import gettext as _
from rest_framework.exceptions import ValidationError

from portalderepasse.companies.models import CompanyInvite
from portalderepasse.users.models import Permission


def validate_non_existing_company_invite(email, phone, cpf):
    try:
        invite = CompanyInvite.objects.get(
            Q(email=email)
            | Q(Q(phone__isnull=False) & Q(phone=phone))
            | Q(Q(cpf__isnull=False) & Q(cpf=cpf)),
        )

        if invite.email == email:
            msg = _("Company invite with this email already exists.")
        elif invite.phone == phone:
            msg = _("Company invite with this phone already exists.")
        else:
            msg = _("Company invite with this CPF already exists.")
        raise ValidationError({"detail": msg})
    except CompanyInvite.DoesNotExist:
        pass


def ensure_company_invite_permission_consistency(attrs):
    """
    Ensure company invite with at least one permission for a content type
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
