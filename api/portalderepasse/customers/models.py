import pghistory
from django.contrib.auth import get_user_model
from django.contrib.contenttypes.fields import GenericRelation
from django.core.exceptions import ValidationError
from django.db import models
from django.utils.translation import gettext_lazy as _
from simple_history.models import HistoricalRecords

from portalderepasse.companies.models import Company
from portalderepasse.documents.models import Document
from portalderepasse.dynamic_fields.models import DynamicField

User = get_user_model()


@pghistory.track()
class Customer(models.Model):
    company = models.ForeignKey(
        Company,
        on_delete=models.PROTECT,
        related_name="customers",
    )
    documents = GenericRelation(Document, related_query_name="customer")
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_customers",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("customer")
        verbose_name_plural = _("customer")
        ordering = ("-created_at",)

    def __str__(self):
        return f"customer {self.id}"

    @property
    def dynamic_field_values(self):
        """Convenience property to access dynamic field values as a dict."""
        return {value.field.name: value.value for value in self.dynamic_values.all()}

    @property
    def name(self):
        full_name = self.dynamic_values.filter(field__name="Nome completo").first()
        return full_name.value if full_name else None

    @property
    def cpf(self):
        cpf = self.dynamic_values.filter(field__name="CPF").first()
        return cpf.value if cpf else None

    @property
    def email(self):
        email = self.dynamic_values.filter(field__name="E-mail").first()
        return email.value if email else None

    @property
    def phone(self):
        phone = self.dynamic_values.filter(field__name="Celular").first()
        return phone.value if phone else None

    @property
    def analysis_count(self) -> int:
        return self.analyses.count()

    @property
    def contract_count(self) -> int:
        return self.contracts.count()


@pghistory.track()
class CustomerDynamicFieldValue(models.Model):
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="dynamic_values",
    )
    field = models.ForeignKey(
        DynamicField,
        on_delete=models.PROTECT,
        related_name="customer_values",
    )
    value = models.TextField(
        null=True,
        blank=True,
    )  # Stores the actual value entered by/for the customer

    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_customer_dynamic_field_values",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["customer", "field"],
                name="unique_field_value_per_customer",
            ),
        ]

    def __str__(self):
        return f"{self.customer} - {self.field.name}: {self.value}"

    def save(self, *args, **kwargs):
        self.full_clean()  # Run validation before saving
        super().save(*args, **kwargs)

    def clean(self):
        # Ensure the field belongs to the customer's company
        if self.field.company != self.customer.company:
            raise ValidationError(
                _("The dynamic field must belong to the customer's company."),
            )

        # Validate value based on field type
        if self.field.type == "select" and self.value:
            valid_options = self.field.select_options
            if self.value not in valid_options:
                raise ValidationError(
                    _(
                        f"Value must be one of the predefined options: "
                        f"{', '.join(valid_options)}",
                    ),
                )
        elif (
            self.field.type == "text"
            and self.value
            and len(self.value) > self.field.max_length
        ):
            raise ValidationError(
                _(
                    f"Value exceeds maximum length of "
                    f"{self.field.max_length} characters.",
                ),
            )

        # Validate uniqueness of CPF or CNPJ across customers
        if self.field.name in ["CPF", "CNPJ"] and self.value:
            # Check for other customers with the same value for this field
            conflicting_values = CustomerDynamicFieldValue.objects.filter(
                field__name=self.field.name,
                field__company=self.field.company,
                value=self.value,
            ).exclude(customer=self.customer)  # Exclude the current customer

            if conflicting_values.exists():
                raise ValidationError(
                    _("A customer with {field_name} '{value}' already exists.").format(
                        field_name=self.field.name,
                        value=self.value,
                    ),
                )


class CustomerDynamicField(DynamicField):
    customer_segment = models.CharField(
        max_length=50,
        null=True,
        blank=True,
        help_text=_("Segmento do cliente"),
    )
    history = HistoricalRecords()

    class Meta:
        ordering = ["position", "name"]

    def save(self, *args, **kwargs):
        self.module = "customers"
        super().save(*args, **kwargs)
