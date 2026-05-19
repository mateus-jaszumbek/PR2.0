from django.utils.translation import gettext as _
from rest_framework.exceptions import ValidationError

from portalderepasse.dynamic_fields.models import DynamicField


def validate_columns_name(
    columns,
    company,
):
    dynamic_fields = DynamicField.objects.filter(
        name__in=columns,
        company=company,
        is_active=True,
    )
    dynamic_field_names = [field.name for field in dynamic_fields]
    invalid_fields = [name for name in columns if name not in dynamic_field_names]
    if invalid_fields:
        raise ValidationError(
            {
                "columns": _(
                    "The following dynamic fields are invalid: {fields}.",
                ).format(fields=", ".join(invalid_fields)),
            },
        )
