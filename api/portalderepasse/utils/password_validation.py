import re

from django.core.exceptions import ValidationError
from django.utils.translation import gettext as _


class UppercaseValidator:
    """
    Validator to ensure that the password contains at least one uppercase letter.
    """

    def validate(self, password, user=None):
        if not any(char.isupper() for char in password):
            raise ValidationError(
                _("Your password must contain at least one uppercase letter."),
                code="password_no_uppercase",
            )

    def get_help_text(self):
        return _("Your password must contain at least one uppercase letter.")


class SpecialCharacterValidator:
    """
    Validator to ensure that the password contains at least one special character.
    """

    def validate(self, password, user=None):
        if not re.search(r"[!@#$%^&*(),.?\":{}|<>_\[\]\\/\'`~+=;]", password):
            raise ValidationError(
                _("Your password must contain at least one special character."),
                code="password_no_special",
            )

    def get_help_text(self):
        return _("Your password must contain at least one special character.")


class NumberValidator:
    """
    Validator to ensure that the password contains at least one number.
    """

    def validate(self, password, user=None):
        if not re.search(r"\d", password):
            raise ValidationError(
                _("Your password must contain at least one number."),
                code="password_no_number",
            )

    def get_help_text(self):
        return _("Your password must contain at least one number.")
