import uuid

import pghistory
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import models
from django.db.models import Q
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from django_cpf_cnpj.fields import CNPJField
from django_cpf_cnpj.fields import CPFField
from phonenumber_field.modelfields import PhoneNumberField
from simple_history.models import HistoricalRecords

from portalderepasse.users.models import Group
from portalderepasse.users.models import Permission

User = get_user_model()


@pghistory.track()
class Company(models.Model):
    display_name = models.CharField(max_length=255, blank=True, null=True)
    full_name = models.CharField(max_length=255)
    cnpj = CNPJField(masked=True, null=True, blank=True, unique=True)
    cpf = CPFField(masked=True, null=True, blank=True, unique=True)
    email = models.EmailField(null=True, blank=True)
    phone = PhoneNumberField(
        verbose_name=_("phone"),
        null=True,
        unique=True,
    )
    alternative_phone = PhoneNumberField(
        verbose_name=_("alternative phone"),
        null=True,
        unique=True,
    )
    website_url = models.URLField(null=True, blank=True)
    logo = models.ImageField(null=True, blank=True, upload_to="company_log")
    state_registration = models.CharField(max_length=255, blank=True, null=True)
    members = models.ManyToManyField(User, through="Membership")
    zipcode = models.CharField(max_length=255, null=True, blank=True)
    number = models.CharField(_("Street number"), null=True, blank=True)
    street = models.CharField(max_length=255, null=True, blank=True)
    neighbourhood = models.CharField(max_length=255, null=True, blank=True)
    city = models.CharField(max_length=255, null=True, blank=True)
    state = models.CharField(max_length=255, null=True, blank=True)
    country = models.CharField(max_length=255, null=True, blank=True)
    complement = models.CharField(max_length=255, null=True, blank=True)

    last_analysis_stage = models.ForeignKey(
        "workflow.WorkflowStage",
        on_delete=models.CASCADE,
        related_name="companies_as_last_analysis_stage",
        null=True,
        blank=True,
    )
    last_contracts_stage = models.ForeignKey(
        "workflow.WorkflowStage",
        on_delete=models.CASCADE,
        related_name="companies_as_last_contracts_stage",
        null=True,
        blank=True,
    )

    email_sent_in_current_month_count = models.IntegerField(default=0)
    whatsapp_sent_in_current_month_count = models.IntegerField(default=0)

    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_companies",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("company data")
        verbose_name_plural = _("companies data")

    def __str__(self):
        return f"Company {self.id} - {self.full_name}"

    def save(self, *args, **kwargs):
        if not self.display_name:
            self.display_name = self.full_name
        super().save(*args, **kwargs)

    @property
    def active_subscription(self):
        try:
            return self.subscriptions.get(
                Q(suspension_applied_at=None)
                & (Q(valid_until=None) | Q(valid_until__gt=timezone.now())),
            )
        except self.subscriptions.model.DoesNotExist:
            return None

    @property
    def storage_usage_megabytes(self):
        analysis_attachments_storage_usage = sum(
            sum(attachment.file.size for attachment in analysis.attachments.all())
            for analysis in self.analysis.prefetch_related("attachments")
        )
        contract_attachment_storage_usage = sum(
            sum(attachment.file.size for attachment in contract.attachments.all())
            for contract in self.contracts.prefetch_related("attachments")
        )
        documents_storage_usage = sum(
            document.file.size for document in self.documents.all()
        )

        return (
            sum(
                [
                    analysis_attachments_storage_usage,
                    contract_attachment_storage_usage,
                    documents_storage_usage,
                ],
            )
            / 1000000
        )

    @property
    def active_members_count(self):
        return self.memberships.filter(is_active=True).count()

    @property
    def contract_created_in_current_month_count(self):
        current_month = timezone.now().month
        return self.contracts.filter(created_at__month=current_month).count()


@pghistory.track()
class Branch(models.Model):
    name = models.CharField(max_length=255)
    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="branches",
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_branches",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("branch")
        verbose_name_plural = _("branches")

    def __str__(self):
        return f"Branch {self.id}"


@pghistory.track()
class Membership(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="memberships",
    )
    is_admin = models.BooleanField(default=False)
    own_data_only = models.BooleanField(
        default=False,
        help_text=_("Designates whether user has access only owned data"),
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("membership")
        verbose_name_plural = _("memberships")

    def __str__(self):
        return f"Membership {self.id} - {self.company.full_name} - {self.user.name}"


@pghistory.track()
class CompanyInvite(models.Model):
    """
    Model for inviting users to a particular company (CNPJ).

    This model is intended for company admins to invite users to a company.
    The user during registration will be able to accept the invite and join the company
    by providing more information
    """

    name = models.CharField(_("Name of User"), max_length=255)
    email = models.EmailField(_("email address"), unique=True)
    key = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    phone = PhoneNumberField(
        verbose_name=_("phone"),
        null=True,
        blank=True,
        unique=True,
    )
    is_admin = models.BooleanField(default=False)
    own_data_only = models.BooleanField(default=False)
    groups = models.ManyToManyField(
        Group,
        verbose_name=_("groups"),
        blank=True,
        help_text=_(
            "The access profiles this invited user will belongs to. A user will "
            "get all permissions granted to each of their access profiles.",
        ),
        related_name="invites",
    )
    user_permissions = models.ManyToManyField(
        Permission,
        verbose_name=_("user permissions"),
        blank=True,
        help_text=_("Specific permissions for this invited user."),
        related_name="invites",
    )

    cpf = CPFField(masked=True, blank=True, null=True, unique=True)
    user = models.OneToOneField(
        User,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="invite",
    )
    date_joined = models.DateField(null=True, blank=True)
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_invites",
    )
    company = models.ForeignKey(
        "companies.Company",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="invites",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("company invite")
        verbose_name_plural = _("company invites")

    def __str__(self):
        return str(self.id)

    @property
    def frontend_url(self) -> str:
        return f"{settings.FRONTEND_URL}/complete-cadastro/?chave={self.key}"


@pghistory.track()
class CompanyPartner(models.Model):
    """
    Model to represent a partnership between a
    company and another entity (company or individual).
    """

    class PartnershipType(models.TextChoices):
        PARTNER = "partner", _("Partner")
        BROKER = "broker", _("Broker")
        CONSULTANCY = "consultancy", _("Consultancy")

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="partners",
        verbose_name=_("company"),
        help_text=_("The company that owns this partnership."),
    )
    name = models.CharField(
        max_length=255,
        verbose_name=_("name"),
        help_text=_("The name of the partner entity or individual."),
    )
    cnpj = CNPJField(
        masked=True,
        null=True,
        blank=True,
        verbose_name=_("CNPJ"),
        help_text=_("CNPJ of the partner entity, if applicable."),
    )
    cpf = CPFField(
        masked=True,
        null=True,
        blank=True,
        verbose_name=_("CPF"),
        help_text=_("CPF of the partner individual, if applicable."),
    )
    email = models.EmailField(
        null=True,
        blank=True,
        verbose_name=_("email"),
        help_text=_("Email address of the partner."),
    )
    phone = PhoneNumberField(
        null=True,
        blank=True,
        verbose_name=_("phone"),
        help_text=_("Primary phone number of the partner."),
    )
    alternative_phone = PhoneNumberField(
        null=True,
        blank=True,
        verbose_name=_("alternative phone"),
        help_text=_("Alternative phone number of the partner."),
    )
    website_url = models.URLField(
        null=True,
        blank=True,
        verbose_name=_("website URL"),
        help_text=_("Website URL of the partner, if applicable."),
    )
    address = models.CharField(
        max_length=255,
        null=True,
        blank=True,
        verbose_name=_("address"),
        help_text=_("Street address of the partner."),
    )
    zipcode = models.CharField(
        max_length=20,
        null=True,
        blank=True,
        verbose_name=_("zipcode"),
        help_text=_("Zipcode of the partner's address."),
    )
    city = models.CharField(
        max_length=100,
        null=True,
        blank=True,
        verbose_name=_("city"),
        help_text=_("City of the partner's address."),
    )
    state = models.CharField(
        max_length=100,
        null=True,
        blank=True,
        verbose_name=_("state"),
        help_text=_("State of the partner's address."),
    )
    country = models.CharField(
        max_length=100,
        null=True,
        blank=True,
        verbose_name=_("country"),
        help_text=_("Country of the partner's address."),
    )
    partnership_type = models.CharField(
        max_length=100,
        choices=PartnershipType.choices,
        verbose_name=_("partnership type"),
        help_text=_("Type of partnership (e.g., partner, broker, or consultancy)."),
    )
    is_active = models.BooleanField(
        default=True,
        verbose_name=_("is active"),
        help_text=_("Designates whether this partnership is active."),
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_partners",
        verbose_name=_("creator"),
        help_text=_("User who created this partnership record."),
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=_("created at"),
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("updated at"),
    )
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("company partner")
        verbose_name_plural = _("company partners")
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["company", "name"],
                name="unique_company_partner_name",
                violation_error_message=_(
                    "A partner with this name already exists for the company.",
                ),
            ),
        ]

    def __str__(self):
        return f"Partner {self.id} - {self.name} ({self.company.full_name})"


@pghistory.track()
class CompanyPartnerContact(models.Model):
    """
    Model to represent the contact of a CompanyPartner.
    """

    name = models.CharField(
        max_length=255,
        verbose_name=_("full name"),
        help_text=_("Full name of the contact person."),
    )
    email = models.EmailField(
        null=True,
        blank=True,
        verbose_name=_("email address"),
        help_text=_("Email address of the contact (optional)."),
    )
    phone = PhoneNumberField(
        null=True,
        blank=True,
        verbose_name=_("phone number"),
        help_text=_("Phone number of the contact (optional)."),
    )
    company_partner = models.ForeignKey(
        CompanyPartner,
        on_delete=models.CASCADE,
        related_name="contacts",
        verbose_name=_("company partner"),
        help_text=_(
            "The company partner associated with this contact. "
            "Links to a specific partner record.",
        ),
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_partner_contacts",
        verbose_name=_("creator"),
        help_text=_(
            "The user who created this contact. Cannot be deleted while linked.",
        ),
    )
    is_active = models.BooleanField(
        default=True,
        verbose_name=_("active"),
        help_text=_("Indicates whether this contact is active."),
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=_("created at"),
        help_text=_(
            "The timestamp when this contact was created. "
            "Automatically set by the system.",
        ),
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=_("updated at"),
        help_text=_(
            "The timestamp when this contact was last updated. "
            "Automatically updated by the system.",
        ),
    )
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("company partner contact")
        verbose_name_plural = _("company partner contacts")
        constraints = [
            models.UniqueConstraint(
                fields=["company_partner", "name"],
                condition=models.Q(name__isnull=False),
                name="unique_partner_name_contact",
                violation_error_message=_(
                    "A contact with this name is already "
                    "assigned to this company partner.",
                ),
            ),
        ]

    def __str__(self):
        return f"Contact {self.id} - {self.name} for {self.company_partner.name}"

    @property
    def has_analysis_partnerships(self):
        return self.analysis_partnerships.exists()


class CompanyModuleCounter(models.Model):
    ANALYSIS = "analysis"
    CONTRACT = "contract"
    MODULE_CHOICES = {
        ANALYSIS: ANALYSIS,
        CONTRACT: CONTRACT,
    }

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="module_counter",
    )
    module = models.CharField(choices=MODULE_CHOICES)
    initial_number = models.PositiveIntegerField(
        help_text="Initial number for module sequencing "
        "(editable until first row is created).",
    )
    is_number_locked = models.BooleanField(
        default=False,
        help_text="Locks initial_number after first use.",
    )
    last_number = models.PositiveIntegerField(
        default=0,
        help_text="Last used module number (auto-incremented).",
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["company", "module"],
                name="unique_counter_per_company_and_module",
            ),
        ]

    def generate_next_number(self):
        if not self.is_number_locked:
            self.last_number = self.initial_number
            self.is_number_locked = True
        else:
            self.last_number += 1

        self.save()

        return self.last_number
