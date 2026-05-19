from django.utils.translation import gettext as _
from rest_framework.exceptions import ValidationError

from portalderepasse.communications.models import Communication


def validate_communication_name(attrs, company, instance_id=None):
    try:
        qs = Communication.objects.filter(
            company=company,
            name__iexact=attrs.get("name"),
        )
        if instance_id:
            qs = qs.exclude(id=instance_id)

        if qs.exists():
            raise ValidationError(
                {"detail": _("Communication with this name already exists.")},
            )
    except Communication.DoesNotExist:
        pass
