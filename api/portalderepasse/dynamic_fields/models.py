import decimal
import json
from datetime import date
from datetime import datetime
from datetime import time

import pghistory
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db import models
from django.utils.translation import gettext_lazy as _
from django_cpf_cnpj.validators import validate_cnpj
from django_cpf_cnpj.validators import validate_cpf
from phonenumber_field.validators import validate_international_phonenumber
from simple_history.models import HistoricalRecords

from portalderepasse.companies.models import Company

User = get_user_model()


class DynamicFieldValue(models.JSONField):
    """
    A custom field that stores typed data in
    JSON format with extended type support
    """

    description = "A field storing typed data with customer-defined types"

    # Define supported types
    SUPPORTED_TYPES = [
        ("text", "Text"),
        ("date", "Date"),
        ("datetime", "Datetime"),
        ("time", "Time"),
        ("checkbox", "Checkbox"),
        ("boolean", "Boolean"),
        ("currency", "Currency"),
        ("cpf", "CPF"),
        ("cnpj", "CNPJ"),
        ("select", "Select"),
        ("integer", "Integer"),
        ("decimal", "Decimal"),
        ("phone", "Phone"),
        ("email", "Email"),
        ("document", "Document"),
    ]

    def __init__(self, *args, select_options=None, **kwargs):
        """
        select_options: Optional list of valid options
        for 'select' type (e.g., ['option1', 'option2'])
        """
        self.select_options = select_options or []
        super().__init__(*args, **kwargs)

    def validate(self, value, model_instance):
        """Validate the value matches the specified type"""
        super().validate(value, model_instance)
        if value is None and self.null:
            return
        value = json.loads(value)

        if not isinstance(value, dict) or "value" not in value or "type" not in value:
            raise ValidationError("Value must be a dict with 'value' and 'type' keys")

        field_type = value["type"]
        if field_type not in self.SUPPORTED_TYPES:
            raise ValidationError(f"Type must be one of {self.SUPPORTED_TYPES}")

        actual_value = value["value"]

        if field_type == "text" and not isinstance(actual_value, str):
            raise ValidationError("Value must be text")
        if field_type == "date":
            if not isinstance(actual_value, str) or not self._is_valid_date(
                actual_value,
            ):
                raise ValidationError("Value must be a valid date in YYYY-MM-DD format")
        elif field_type == "datetime":
            if not isinstance(actual_value, str) or not self._is_valid_datetime(
                actual_value,
            ):
                raise ValidationError(
                    "Value must be a valid datetime in YYYY-MM-DD HH:MM:SS format",
                )
        elif field_type == "time":
            if not isinstance(actual_value, str) or not self._is_valid_time(
                actual_value,
            ):
                raise ValidationError("Value must be a valid time in HH:MM:SS format")
        elif (field_type == "checkbox" and not isinstance(actual_value, bool)) or (
            field_type == "boolean" and not isinstance(actual_value, bool)
        ):
            raise ValidationError("Value must be a boolean")
        elif field_type == "currency":
            if not isinstance(actual_value, (int, float, decimal.Decimal)):
                raise ValidationError("Value must be a number for currency")
        elif field_type == "cpf":
            if not isinstance(actual_value, str) or not self._is_valid_cpf(
                actual_value,
            ):
                raise ValidationError("Value must be a valid Brazilian CPF")
        elif field_type == "cnpj":
            if not isinstance(actual_value, str) or not self._is_valid_cnpj(
                actual_value,
            ):
                raise ValidationError("Value must be a valid Brazilian CNPJ")
        elif field_type == "select":
            if not isinstance(actual_value, str) or (
                self.select_options and actual_value not in self.select_options
            ):
                raise ValidationError(f"Value must be one of {self.select_options}")
        elif field_type == "integer" and not isinstance(actual_value, int):
            raise ValidationError("Value must be an integer")
        elif field_type == "phone":
            if not isinstance(actual_value, str) or not self._is_valid_phone(
                actual_value,
            ):
                raise ValidationError("Value must be a valid phone")
        elif field_type == "decimal" and not isinstance(
            actual_value,
            (int, float, decimal.Decimal),
        ):
            raise ValidationError("Value must be a decimal number")

    def to_python(self, value):
        """Convert stored JSON to appropriate Python type"""
        if value is None:
            return None
        if isinstance(value, dict) and "value" in value and "type" in value:
            field_type = value["type"]
            actual_value = value["value"]
            try:
                if field_type == "date":
                    return date.fromisoformat(actual_value)
                if field_type == "datetime":
                    return datetime.fromisoformat(actual_value)
                if field_type == "time":
                    return time.fromisoformat(actual_value)
                if field_type in ["checkbox", "boolean"]:
                    return bool(actual_value)
                if field_type in ["currency", "decimal"]:
                    return decimal.Decimal(str(actual_value))
                if field_type in ["text", "cpf", "cnpj", "select"]:
                    return str(actual_value)
                if field_type == "integer":
                    return int(actual_value)
            except (ValueError, TypeError) as e:
                raise ValidationError(f"Invalid {field_type} value: {e!s}")
        return value

    # Helper methods for validation
    def _is_valid_date(self, value):
        try:
            date.fromisoformat(value)
            return True
        except ValueError:
            return False

    def _is_valid_datetime(self, value):
        try:
            datetime.fromisoformat(value)
            return True
        except ValueError:
            return False

    def _is_valid_time(self, value):
        try:
            time.fromisoformat(value)
            return True
        except ValueError:
            return False

    def _is_valid_cpf(self, cpf):
        """Validate Brazilian CPF (11 digits, with verification digits)"""
        return validate_cpf(cpf)

    def _is_valid_phone(self, phone):
        """Validate E.164 phone number and return boolean."""
        try:
            validate_international_phonenumber(phone)
            return True
        except ValidationError:
            return False

    def _is_valid_cnpj(self, cnpj):
        """Validate Brazilian CNPJ (14 digits, with verification digits)"""
        return validate_cnpj(cnpj)

    def formfield(self, **kwargs):
        """Customize form field rendering (optional)"""
        from django import forms

        field_type = (
            self.get_field_type()
        )  # You'll need to implement this based on your model

        if field_type == "date":
            return forms.DateField(**kwargs)
        if field_type == "datetime":
            return forms.DateTimeField(**kwargs)
        if field_type == "time":
            return forms.TimeField(**kwargs)
        if field_type in ["checkbox", "boolean"]:
            return forms.BooleanField(**kwargs)
        if field_type == "currency":
            return forms.DecimalField(decimal_places=2, **kwargs)
        if field_type == "cpf":
            return forms.CharField(max_length=14, **kwargs)
        if field_type == "cnpj":
            return forms.CharField(max_length=18, **kwargs)
        if field_type == "select":
            return forms.ChoiceField(
                choices=[(opt, opt) for opt in self.select_options],
                **kwargs,
            )
        if field_type == "integer":
            return forms.IntegerField(**kwargs)
        if field_type == "decimal":
            return forms.DecimalField(**kwargs)
        return forms.CharField(**kwargs)

    def get_field_type(self):
        """Placeholder: Override or implement to return the current field type"""
        # This should be customized based on how you store the type selection
        return "text"  # Default fallback


@pghistory.track()
class DynamicFieldTabTemplate(models.Model):
    MODULES = [
        ("customers", _("Customers")),
        ("analysis", _("Analysis")),
        ("contracts", _("Contracts")),
    ]

    name = models.TextField()
    is_mandatory = models.BooleanField(default=False)
    is_fixed = models.BooleanField(default=False)
    cannot_have_dynamic_fields = models.BooleanField(default=False)
    module = models.CharField(max_length=50, choices=MODULES, default="customers")
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_dynamic_field_tab_templates",
    )
    position = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position", "name"]

    def __str__(self):
        return f"{self.name} - ID {self.id}"


@pghistory.track()
class DynamicFieldTab(models.Model):
    MODULES = [
        ("customers", _("Customers")),
        ("analysis", _("Analysis")),
        ("contracts", _("Contracts")),
    ]

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="dynamic_field_tabs",
    )
    name = models.TextField()
    template = models.ForeignKey(
        DynamicFieldTabTemplate,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    is_mandatory = models.BooleanField(default=False)
    cannot_have_dynamic_fields = models.BooleanField(default=False)
    is_fixed = models.BooleanField(default=False)
    module = models.CharField(max_length=50, choices=MODULES, default="customers")
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_dynamic_field_tabs",
    )
    position = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["company", "template"],
                name="unique_tab_template_per_company",
            ),
            models.UniqueConstraint(
                fields=["company", "name", "module"],
                name="unique_tab_name_per_company_per_module",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ID {self.pk or 'None'}"

    def no_groups_dynamic_fields(self):
        return self.fields.filter(group__isnull=True)


@pghistory.track()
class DynamicFieldGroupTemplate(models.Model):
    MODULES = [
        ("customers", _("Customers")),
        ("analysis", _("Analysis")),
        ("contracts", _("Contracts")),
    ]

    name = models.TextField()
    is_mandatory = models.BooleanField(default=False)
    is_fixed = models.BooleanField(default=False)
    module = models.CharField(max_length=50, choices=MODULES, default="customers")
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_dynamic_field_group_templates",
    )
    tab_template = models.ForeignKey(
        DynamicFieldTabTemplate,
        on_delete=models.PROTECT,
        related_name="group_templates",
    )
    position = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "tab_template"],
                name="unique_group_template_per_tab_template",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ID {self.id}"


@pghistory.track()
class DynamicFieldGroup(models.Model):
    CUSTOMERS = "customers"
    ANALYSIS = "analysis"
    CONTRACTS = "contracts"
    MODULES = [
        (CUSTOMERS, _("Customers")),
        (ANALYSIS, _("Analysis")),
        (CONTRACTS, _("Contracts")),
    ]
    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="dynamic_field_groups",
    )
    name = models.TextField()
    is_mandatory = models.BooleanField(default=False)
    is_fixed = models.BooleanField(default=False)
    template = models.ForeignKey(
        DynamicFieldGroupTemplate,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    module = models.CharField(max_length=50, choices=MODULES, default=CUSTOMERS)
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_dynamic_field_groups",
    )
    tab = models.ForeignKey(
        DynamicFieldTab,
        on_delete=models.PROTECT,
        related_name="groups",
    )
    position = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "tab", "company"],
                name="unique_group_per_tab_per_company",
            ),
            models.UniqueConstraint(
                fields=["template", "company"],
                name="unique_group_template_per_company",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ID {self.id}"


@pghistory.track()
class DynamicFieldTemplate(models.Model):
    CUSTOMERS = "customers"
    ANALYSIS = "analysis"
    CONTRACTS = "contracts"
    MODULES = [
        (CUSTOMERS, _("Customers")),
        (ANALYSIS, _("Analysis")),
        (CONTRACTS, _("Contracts")),
    ]

    name = models.TextField()
    description = models.TextField(null=True, blank=True)
    type = models.CharField(
        max_length=50,
        choices=DynamicFieldValue.SUPPORTED_TYPES,
        default="text",
    )
    max_length = models.PositiveIntegerField(default=255)
    module = models.CharField(max_length=50, choices=MODULES, default=CUSTOMERS)
    is_required = models.BooleanField(default=False)
    is_list_display = models.BooleanField(
        default=False,
        help_text="Should be displayed in list view",
    )
    columns_count = models.PositiveSmallIntegerField(
        choices=[(1, "1"), (2, "2"), (3, "3")],
        default=1,
    )
    position = models.PositiveSmallIntegerField()
    tab_template = models.ForeignKey(
        DynamicFieldTabTemplate,
        on_delete=models.PROTECT,
        related_name="field_templates",
    )
    group_template = models.ForeignKey(
        DynamicFieldGroupTemplate,
        on_delete=models.PROTECT,
        related_name="field_templates",
        null=True,
        blank=True,
    )
    is_fixed = models.BooleanField(default=False)
    editable = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    dependencies = models.JSONField(
        null=True,
        blank=True,
    )  # Ex.: {'estado_civil': {'value': 'Casado', 'show': ['regime_matrimonial']}}
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_dynamic_field_templates",
    )
    select_options = models.JSONField(
        null=True,
        blank=True,
        help_text="Predefined options for 'select' type fields "
        "(e.g., ['Option 1', 'Option 2'])",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "module"],
                name="unique_field_per_module",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ID {self.id}"

    def save(self, *args, **kwargs):
        if not self.tab_template and self.group_template:
            self.tab_template = self.group_template.tab_template
        super().save()

    def clean(self):
        if self.tab_template and self.tab_template.module != self.module:
            raise ValidationError(
                _("O módulo do campo deve corresponder ao módulo da aba."),
            )

        if (
            self.group_template
            and self.tab_template != self.group_template.tab_template
        ):
            raise ValidationError(
                _("A aba do grupo deve corresponder à aba do campo."),
            )


@pghistory.track()
class DynamicField(models.Model):
    MAX_LIST_DISPLAY_COUNT = 10
    CUSTOMERS = "customers"
    ANALYSIS = "analysis"
    CONTRACTS = "contracts"
    MODULES = [
        (CUSTOMERS, _("Customers")),
        (ANALYSIS, _("Analysis")),
        (CONTRACTS, _("Contracts")),
    ]
    SUPPORTED_CURRENCIES = [
        ("BRL", _("Brazilian Real")),
    ]

    name = models.TextField()
    description = models.TextField(null=True, blank=True)
    type = models.CharField(
        max_length=50,
        choices=DynamicFieldValue.SUPPORTED_TYPES,
        default="text",
    )
    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="dynamic_fields",
    )
    template = models.ForeignKey(
        DynamicFieldTemplate,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    max_length = models.PositiveIntegerField(default=255)
    module = models.CharField(max_length=50, choices=MODULES, default=CUSTOMERS)
    is_required = models.BooleanField(default=False)
    is_list_display = models.BooleanField(
        default=False,
        help_text="Should be displayed in list view",
    )
    default_value = models.TextField(null=True, blank=True)
    position = models.PositiveSmallIntegerField()
    columns_count = models.PositiveSmallIntegerField(
        choices=[(1, "1"), (2, "2"), (3, "3")],
        default=1,
    )
    tab = models.ForeignKey(
        DynamicFieldTab,
        on_delete=models.PROTECT,
        related_name="fields",
    )
    group = models.ForeignKey(
        DynamicFieldGroup,
        on_delete=models.PROTECT,
        related_name="fields",
        null=True,
        blank=True,
    )
    is_fixed = models.BooleanField(default=False)
    editable = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    dependencies = models.JSONField(
        null=True,
        blank=True,
    )  # Ex.: {'estado_civil': {'value': 'Casado', 'show': ['regime_matrimonial']}}
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_dynamic_fields",
    )
    select_options = models.JSONField(
        null=True,
        blank=True,
        help_text="Predefined options for 'select' type fields "
        "(e.g., ['Option 1', 'Option 2'])",
    )
    currency = models.CharField(
        null=True,
        blank=True,
        choices=SUPPORTED_CURRENCIES,
        help_text="Predefined options for 'currency' type fields (e.g., 'BRL')",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "module", "company"],
                name="unique_field_per_module_per_company",
            ),
            models.UniqueConstraint(
                fields=["template", "company"],
                name="unique_field_template_per_company",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ID {self.id}"

    def save(self, *args, **kwargs):
        if not self.tab and self.group:
            self.tab = self.group.tab
        super().save(*args, **kwargs)

    def clean(self):
        if self.type == "select" and (
            not self.select_options or not isinstance(self.select_options, list)
        ):
            raise ValidationError(
                _("Campo do tipo 'select' deve ter opções predefinidas."),
            )

        if self.type == "currency" and not self.currency:
            raise ValidationError(
                _("Campo do tipo 'currency' deve ter moeda associada."),
            )
        if self.tab.module != self.module:
            raise ValidationError(
                _("O módulo do campo deve corresponder ao módulo da aba."),
            )

        if self.group and self.tab != self.group.tab:
            raise ValidationError(
                _("A aba do grupo deve corresponder à aba do campo."),
            )

        # validation for is_list_display limit
        if self.is_list_display:
            """
            Count existing fields with is_list_display=True
            for the same module and company
            """

            existing_count = (
                DynamicField.objects.filter(
                    company=self.company,
                    module=self.module,
                    is_list_display=True,
                )
                .exclude(id=self.id)
                .count()
            )  # Exclude current instance if updating

            if existing_count >= DynamicField.MAX_LIST_DISPLAY_COUNT:
                raise ValidationError(
                    _(
                        "Não é possível ter mais de 10 campos "
                        "com 'is_list_display=True' por módulo.",
                    ),
                )
