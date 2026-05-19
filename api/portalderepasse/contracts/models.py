import uuid
from itertools import chain

import pghistory
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.contenttypes.fields import GenericRelation
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from django_cpf_cnpj.fields import CPFField
from rest_framework.exceptions import ValidationError
from simple_history.models import HistoricalRecords

from portalderepasse.companies.models import Company
from portalderepasse.companies.models import CompanyPartner
from portalderepasse.companies.models import CompanyPartnerContact
from portalderepasse.customers.models import Customer
from portalderepasse.documents.models import Document
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.workflow.models import WorkflowStage

User = get_user_model()


@pghistory.track()
class Contract(models.Model):
    key = models.UUIDField(default=uuid.uuid4, unique=True)
    number = models.TextField(blank=True, null=True)
    company = models.ForeignKey(
        Company,
        on_delete=models.PROTECT,
        related_name="contracts",
    )
    documents = GenericRelation(Document, related_query_name="contracts")
    customers = models.ManyToManyField(
        Customer,
        through="ContractApplication",
        through_fields=("contract", "customer"),
        related_name="contracts",
    )
    responsible_users = models.ManyToManyField(
        User,
        through="ContractResponsibility",
        through_fields=("contract", "user"),
        related_name="responsible_contract",
    )
    company_partners = models.ManyToManyField(
        CompanyPartner,
        through="ContractPartnership",
        through_fields=("contract", "company_partner"),
        related_name="partnered_contract",
        blank=True,
    )
    required_dynamic_fields = models.ManyToManyField(
        DynamicField,
        related_name="required_for_contracts",
        help_text=_("Dynamic fields required for this contract."),
        blank=True,
    )
    unrequired_dynamic_fields = models.ManyToManyField(
        DynamicField,
        related_name="unrequired_for_contracts",
        help_text=_("Dynamic fields unrequired for this contract."),
        blank=True,
    )
    cpf = CPFField(masked=True, null=True, blank=True, unique=True)
    customer_portal_access_sent_at = models.DateTimeField(null=True, blank=True)
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_contracts",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("contract")
        verbose_name_plural = _("contract")
        ordering = ("-created_at",)
        permissions = [("can_export_contracts", "Can export contracts")]

    def __str__(self):
        return f"Contract {self.id}"

    def clean(self):
        """Validate required_dynamic_fields constraints."""
        super().clean()  # Call parent clean method
        # Validate after saving to check ManyToMany relationships
        self.validate_required_dynamic_fields()

    def validate_required_dynamic_fields(self):
        """Validate that required_dynamic_fields meet the constraints."""
        if not self.company:
            raise ValidationError(
                _(
                    "Contract must have a company before setting "
                    "required customer dynamic fields.",
                ),
            )

        fields = chain(
            self.required_dynamic_fields.all(),
            self.unrequired_dynamic_fields.all(),
        )

        invalid_fields = []
        for field in fields:
            if field.company != self.company or field.module not in (
                "customers",
                "contracts",
            ):
                invalid_fields.append(field.name)

        if invalid_fields:
            raise ValidationError(
                _(
                    "The following dynamic fields do not meet the requirements "
                    "(must belong to the same company, and have "
                    "module equal 'customers' or 'contracts'.): {field_names}",
                ).format(field_names=", ".join(invalid_fields)),
            )

    def _get_latest_evolution(self):
        if not hasattr(self, "_latest_evolution"):
            self._latest_evolution = (
                self.contract_logs.filter(type="evolution")
                .order_by("-created_at")
                .first()
            )
        return self._latest_evolution

    @property
    def current_stage(self):
        latest = self._get_latest_evolution()
        return latest.to_stage if latest else None

    @property
    def current_progress_percent(self):
        latest = self._get_latest_evolution()
        return latest.to_stage.progress_percent if latest else None

    @property
    def current_deadline_days(self):
        latest = self._get_latest_evolution()
        return latest.to_stage.deadline_days if latest else None

    @property
    def current_time_elapsed_days(self):
        latest = self._get_latest_evolution()
        if not latest:
            return None
        elapsed = (timezone.now() - latest.created_at).days
        deadline = latest.to_stage.deadline_days
        if deadline is not None:
            return min(elapsed, deadline)
        return elapsed

    @property
    def current_deadline_at(self):
        latest = self._get_latest_evolution()
        return latest.deadline_at

    @property
    def current_group(self):
        latest = self._get_latest_evolution()
        return latest.to_stage.group if latest else None

    @property
    def current_reason(self):
        latest = self._get_latest_evolution()
        return latest.reason if latest else None

    @property
    def customer_portal_access_url(self):
        return (
            f"{settings.FRONTEND_URL}/portal-do-cliente/"
            f"?module=contracts&id={self.id}&key={self.key}"
        )


class ContractDynamicField(DynamicField):
    contract_number = models.CharField(
        max_length=50,
        null=True,
        blank=True,
        help_text=_("Número do contrato"),
    )
    history = HistoricalRecords()

    class Meta:
        pass

    def save(self, *args, **kwargs):
        self.module = "contracts"
        super().save(*args, **kwargs)


@pghistory.track()
class ContractDynamicFieldValue(models.Model):
    contract = models.ForeignKey(
        Contract,
        on_delete=models.CASCADE,
        related_name="dynamic_values",
    )
    field = models.ForeignKey(
        DynamicField,
        on_delete=models.PROTECT,
        related_name="contract_values",
    )
    value = models.TextField(
        null=True,
        blank=True,
    )  # Stores the actual value entered by/for the customer

    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_contract_dynamic_field_values",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["contract", "field"],
                name="unique_field_value_per_contract",
            ),
        ]

    def __str__(self):
        return f"{self.contract} - {self.field.name}: {self.value}"

    def save(self, *args, **kwargs):
        self.full_clean()  # Run validation before saving
        super().save(*args, **kwargs)

    def clean(self):
        # Ensure the field belongs to the customer's company
        if self.field.company != self.contract.company:
            raise ValidationError(
                _("The dynamic field must belong to the contract's company."),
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
                    f"Value exceeds maximum length of {self.field.max_length} "
                    f"characters.",
                ),
            )


@pghistory.track()
class ContractAttachment(models.Model):
    name = models.CharField(max_length=255)
    file = models.FileField(upload_to="contract_attachment/")
    contract = models.ForeignKey(
        Contract,
        on_delete=models.PROTECT,
        related_name="attachments",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()


@pghistory.track()
class ContractResponsibility(models.Model):
    """
    Model to represent the responsibility relationship between a User and a Contract.
    Tracks which users are responsible for a contract and who created the assignment.
    """

    contract = models.ForeignKey(
        Contract,
        on_delete=models.CASCADE,
        related_name="responsibilities",
        verbose_name=_("contract"),
        help_text=_(
            "The contract associated with this responsibility. "
            "Links to a specific user record.",
        ),
    )
    user = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="contract_responsibilities",
        verbose_name=_("user"),
        help_text=_(
            "The user assigned as responsible for this contract. "
            "Cannot be deleted while linked.",
        ),
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_contract_responsibilities",
        verbose_name=_("creator"),
        help_text=_(
            "The user who created this responsibility assignment. "
            "Cannot be deleted while linked.",
        ),
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=_("created at"),
        help_text=_(
            "The timestamp when this responsibility assignment "
            "was created. Automatically set by the system.",
        ),
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("updated at"),
        help_text=_(
            "The timestamp when this responsibility assignment was "
            "last updated. Automatically updated by the system.",
        ),
    )
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("contract responsibility")
        verbose_name_plural = _("contract responsibilities")
        constraints = [
            models.UniqueConstraint(
                fields=["contract", "user"],
                name="unique_contract_user_responsibility",
                violation_error_message=_(
                    "This user is already assigned as a responsible for this contract.",
                ),
            ),
        ]

    def __str__(self):
        return f"Responsibility {self.id} - {self.user} for {self.contract}"


@pghistory.track()
class ContractPartnership(models.Model):
    """
    Model to represent the partnership relationship
    between a CompanyPartner and a contract.
    """

    contract = models.ForeignKey(
        Contract,
        on_delete=models.CASCADE,
        related_name="partnerships",
        verbose_name=_("contract"),
        help_text=_("The contract associated with this partnership."),
    )
    company_partner = models.ForeignKey(
        CompanyPartner,
        on_delete=models.PROTECT,
        related_name="partner_contract",
        verbose_name=_("company partner"),
        help_text=_("The company partner assigned as responsible for this contract."),
    )
    responsible_contacts = models.ManyToManyField(
        CompanyPartnerContact,
        related_name="contract_partnerships",
        verbose_name=_("responsible contacts"),
        help_text=_(
            "The responsible contacts of the partner "
            "assigned as responsible for this contract.",
        ),
        blank=True,
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_contract_partnerships",
        verbose_name=_("creator"),
        help_text=_("The user who created this partnership assignment."),
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=_("created at"),
        help_text=_("The timestamp when this partnership assignment was created."),
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("updated at"),
        help_text=_("The timestamp when this partnership assignment was last updated."),
    )
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("contract partnership")
        verbose_name_plural = _("contract partnerships")
        constraints = [
            models.UniqueConstraint(
                fields=["contract", "company_partner"],
                name="unique_contract_company_partner",
                violation_error_message=_(
                    "This company partner is already assigned to this contract.",
                ),
            ),
        ]

    def __str__(self):
        return (
            f"Partnership {self.id} - {self.company_partner.name} "
            f"for contract {self.contract.id}"
        )


@pghistory.track()
class ContractLog(models.Model):
    TYPE_CHOICES = [
        ("evolution", _("Evolution")),
        ("note", _("Note")),
    ]

    contract = models.ForeignKey(
        Contract,
        on_delete=models.CASCADE,
        related_name="contract_logs",
        verbose_name=_("contract"),
        help_text=_("The contract associated with this log or note."),
    )
    from_stage = models.ForeignKey(
        WorkflowStage,
        on_delete=models.PROTECT,
        related_name="from_contract_logs",
        blank=True,
        null=True,
        verbose_name=_("from stage"),
        help_text=_("The previous stage in the evolution."),
    )
    to_stage = models.ForeignKey(
        WorkflowStage,
        on_delete=models.PROTECT,
        related_name="to_contract_logs",
        blank=True,
        null=True,
        verbose_name=_("to stage"),
        help_text=_("The next stage in the evolution."),
    )
    reason = models.TextField(
        blank=True,
        verbose_name=_("reason"),
        help_text=_("The reason for the evolution."),
    )
    note = models.TextField(
        blank=True,
        verbose_name=_("note"),
        help_text=_("The note content."),
    )
    type = models.CharField(
        max_length=10,
        choices=TYPE_CHOICES,
        verbose_name=_("type"),
        help_text=_("The type of this record: evolution or note."),
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_contract_logs",
        verbose_name=_("creator"),
        help_text=_("The user who created this log or note."),
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=_("created at"),
        help_text=_("The timestamp when this record was created."),
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("updated at"),
        help_text=_("The timestamp when this record was last updated."),
    )
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("contract log")
        verbose_name_plural = _("contract logs")
        ordering = ["-created_at"]

    def __str__(self):
        return f"ContractLog {self.id} - {self.type} for {self.contract}"

    def save(self, *args, **kwargs):
        self.full_clean()  # Run validation before saving
        super().save(*args, **kwargs)

    def clean(self):
        super().clean()
        if self.type == "evolution":
            if not self.to_stage:
                raise ValidationError(_("For evolution type, to_stage must be filled."))
            is_first_evolution = not self.contract.contract_logs.filter(
                type="evolution",
            ).exists()
            if not is_first_evolution and not self.from_stage:
                raise ValidationError(
                    _(
                        "For evolution type, from_stage must be "
                        "filled except for the first evolution.",
                    ),
                )
            if self.from_stage == self.to_stage:
                raise ValidationError(
                    _("From stage and to stage must be different for evolution."),
                )
            if (
                not is_first_evolution
                and self.from_stage != self.contract._get_latest_evolution().to_stage
            ):
                raise ValidationError(
                    _(
                        "From stage must match the current "
                        "stage for non-first evolutions.",
                    ),
                )
        elif self.type == "note":
            if not self.note:
                raise ValidationError(_("For note type, note must be filled."))
            if self.from_stage is not None or self.to_stage is not None or self.reason:
                raise ValidationError(
                    _(
                        "For note type, only note should be filled; "
                        "from_stage, to_stage, and reason should be empty.",
                    ),
                )
        else:
            raise ValidationError(_("Invalid type. Must be 'evolution' or 'note'."))

    @property
    def deadline_at(self):
        return self.created_at + timezone.timedelta(days=self.to_stage.deadline_days)

    @property
    def previous_log(self):
        try:
            return (
                ContractLog.objects.filter(
                    contract=self.contract,
                    to_stage=self.from_stage,
                )
                .order_by("-created_at")
                .first()
            )
        except ContractLog.DoesNotExist:
            return None


@pghistory.track()
class ContractApplication(models.Model):
    """
    Model to represent the relationship between a
    Customer and a contract via an application.
    """

    contract = models.ForeignKey(
        Contract,
        on_delete=models.CASCADE,
        related_name="applications",
        verbose_name=_("contract"),
        help_text=_("The contract associated with this application."),
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="contract_applications",
        verbose_name=_("customer"),
        help_text=_("The customer associated with this contract application."),
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_contract_applications",
        verbose_name=_("creator"),
        help_text=_("The user who created this application assignment."),
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=_("created at"),
        help_text=_("The timestamp when this application was created."),
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("updated at"),
        help_text=_("The timestamp when this application was last updated."),
    )
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("contract application")
        verbose_name_plural = _("contract applications")
        constraints = [
            models.UniqueConstraint(
                fields=["contract", "customer"],
                name="unique_contract_customer_application",
                violation_error_message=_(
                    "This customer is already assigned as an "
                    "applicant for this company partner.",
                ),
            ),
        ]

    def __str__(self):
        return (
            f"Contract Application {self.id} - {self.customer} for {self.contract.id}"
        )


@pghistory.track()
class ContractAccountability(models.Model):
    TYPE_CHOICES = [
        ("INCOME", _("Income")),
        ("EXPENSE", _("Expense")),
    ]
    SOURCE_CHOICES = [
        ("CUSTOMER", _("Customer")),
        ("INTERNAL_SPENDING", _("Internal Spending")),
    ]

    type = models.CharField(
        max_length=10,
        choices=TYPE_CHOICES,
        verbose_name=_("type"),
        help_text=_("The type of accountability: Input or Output."),
    )
    date = models.DateField(
        verbose_name=_("date"),
        help_text=_("The date associated with this accountability entry."),
    )
    source = models.CharField(
        max_length=20,
        choices=SOURCE_CHOICES,
        verbose_name=_("source"),
        help_text=_("The source of the accountability: Customer or Internal Spending."),
    )
    description = models.TextField(
        blank=True,
        verbose_name=_("description"),
        help_text=_("A description of the accountability entry."),
    )
    value_cents = models.PositiveIntegerField(
        verbose_name=_("value cents"),
        help_text=_("The value in cents (positive integer)."),
    )
    contract = models.ForeignKey(
        Contract,
        on_delete=models.CASCADE,
        related_name="accountabilities",
        verbose_name=_("contract"),
        help_text=_("The contract associated with this accountability."),
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_contract_accountabilities",
        verbose_name=_("creator"),
        help_text=_("The user who created this accountability entry."),
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=_("created at"),
        help_text=_("The timestamp when this accountability was created."),
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("updated at"),
        help_text=_("The timestamp when this accountability was last updated."),
    )
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("contract accountability")
        verbose_name_plural = _("contract accountabilities")
        ordering = ["-date", "-created_at"]

    def __str__(self):
        return f"Accountability {self.id} - {self.type} for {self.contract}"

    def save(self, *args, **kwargs):
        self.full_clean()  # Run validation before saving
        super().save(*args, **kwargs)

    def clean(self):
        super().clean()
        # Additional validation if needed, e.g., ensure value_cents
        # is positive (already handled by PositiveIntegerField)
