import decimal
from datetime import date
from datetime import datetime
from datetime import time

from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.translation import gettext_lazy as _
from django_cpf_cnpj.validators import is_valid_cnpj
from django_cpf_cnpj.validators import is_valid_cpf
from phonenumber_field.validators import validate_international_phonenumber
from rest_framework.exceptions import ValidationError


class DynamicFieldValueValidator:
    def validate(self, value, field):
        # TODO: Validate against XSS attach

        value = self.to_python(value, field)

        if field.type == "text":
            if len(value) > field.max_length:
                raise ValidationError(
                    {
                        "detail": _(
                            "Text field must be below or equal {max_length} characters",
                        ).format(max_length=field.max_length),
                    },
                )
        elif field.type == "date" and not self._is_valid_date(value):
            raise ValidationError(
                {"detail": _("Value must be a valid date in YYYY-MM-DD format")},
            )
        elif field.type == "datetime" and not self._is_valid_datetime(value):
            raise ValidationError(
                {
                    "detail": _(
                        "Value must be a valid datetime in YYYY-MM-DD HH:MM:SS format",
                    ),
                },
            )
        elif field.type == "time" and not self._is_valid_time(value):
            raise ValidationError(
                {"detail": _("Value must be a valid time in HH:MM:SS format")},
            )
        elif field.type in ["checkbox", "boolean"]:
            if not (isinstance(value, str) and value in ["true", "false"]):
                raise ValidationError(
                    {"detail": _("Value must be a string: 'true' or 'false'")},
                )
        elif field.type == "currency" and not isinstance(
            value,
            (int, float, decimal.Decimal),
        ):
            raise ValidationError({"detail": _("Value must be a number for currency")})
        elif field.type == "cpf" and (
            not isinstance(value, str) or not self._is_valid_cpf(value)
        ):
            raise ValidationError({"detail": _("Value must be a valid Brazilian CPF")})
        elif field.type == "cnpj" and (
            not isinstance(value, str) or not self._is_valid_cnpj(value)
        ):
            raise ValidationError({"detail": _("Value must be a valid Brazilian CNPJ")})
        elif field.type == "select" and (
            not isinstance(value, str)
            or (field.select_options and value not in field.select_options)
        ):
            raise ValidationError(
                {
                    "detail": _("Value must be one of {select_options}").format(
                        select_options=field.select_options,
                    ),
                },
            )
        elif field.type == "integer" and not isinstance(value, int):
            raise ValidationError({"detail": _("Value must be an integer")})
        elif field.type == "phone" and (
            not isinstance(value, str)
            or not (isinstance(value, str) and self._is_valid_phone(value))
        ):
            raise ValidationError({"detail": _("Value must be a valid phone")})
        elif field.type == "decimal" and not isinstance(
            value,
            (int, float, decimal.Decimal),
        ):
            raise ValidationError({"detail": _("Value must be a decimal number")})

    def to_python(self, value, field):
        try:
            if field.type == "date":
                return date.fromisoformat(value)
            if field.type == "datetime":
                return datetime.fromisoformat(value)
            if field.type == "time":
                return time.fromisoformat(value)
            if field.type in ["checkbox", "boolean"]:
                return str(value)
            if field.type in ["currency", "decimal"]:
                return decimal.Decimal(str(value))
            if field.type in ["text", "cpf", "cnpj", "select"]:
                return str(value)
            if field.type == "integer":
                return int(value)
        except (ValueError, TypeError) as e:
            raise ValidationError(f"Invalid {field.type} value: {e!s}")
        return value

    def _is_valid_date(self, value):
        try:
            return isinstance(value, date)
        except ValueError:
            return False

    def _is_valid_datetime(self, value):
        try:
            return isinstance(value, datetime)
        except ValueError:
            return False

    def _is_valid_time(self, value):
        try:
            return isinstance(value, time)
        except ValueError:
            return False

    def _is_valid_cpf(self, cpf):
        """Validate Brazilian CPF (11 digits, with verification digits)"""
        return is_valid_cpf(cpf)

    def _is_valid_phone(self, phone):
        """Validate E.164 phone number"""
        try:
            validate_international_phonenumber(phone)
            return True
        except DjangoValidationError:
            return False

    def _is_valid_cnpj(self, cnpj):
        """Validate Brazilian CNPJ (14 digits, with verification digits)"""
        return is_valid_cnpj(cnpj)

    def _is_valid_boolean(self, value):
        return value in ["true", "false"]
