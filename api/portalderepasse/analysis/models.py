import uuid
from itertools import chain

import pghistory
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.contenttypes.fields import GenericRelation
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from rest_framework.exceptions import ValidationError
from simple_history.models import HistoricalRecords

from portalderepasse.companies.models import Company
from portalderepasse.companies.models import CompanyPartner
from portalderepasse.companies.models import CompanyPartnerContact
from portalderepasse.contracts.models import Contract
from portalderepasse.customers.models import Customer
from portalderepasse.documents.models import Document
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.workflow.models import WorkflowStage

User = get_user_model()


@pghistory.track()
class Analysis(models.Model):
    key = models.UUIDField(default=uuid.uuid4, unique=True)
    number = models.TextField()
    company = models.ForeignKey(
        Company,
        on_delete=models.PROTECT,
        related_name="analysis",
    )
    contract = models.OneToOneField(
        Contract,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="analysis",
    )
    documents = GenericRelation(Document, related_query_name="analysis")
    customers = models.ManyToManyField(
        Customer,
        through="AnalysisApplication",
        through_fields=("analysis", "customer"),
        related_name="analyses",
    )
    responsible_users = models.ManyToManyField(
        User,
        through="AnalysisResponsibility",
        through_fields=("analysis", "user"),
        related_name="responsible_analysis",
    )
    company_partners = models.ManyToManyField(
        CompanyPartner,
        through="AnalysisPartnership",
        through_fields=("analysis", "company_partner"),
        related_name="partnered_analysis",
        blank=True,
    )
    required_dynamic_fields = models.ManyToManyField(
        DynamicField,
        related_name="required_for_analyses",
        help_text=_("Dynamic fields required for this analysis."),
        blank=True,
    )
    unrequired_dynamic_fields = models.ManyToManyField(
        DynamicField,
        related_name="unrequired_for_analyses",
        help_text=_("Dynamic fields unrequired for this analysis."),
        blank=True,
    )
    was_migrated_at = models.DateTimeField(null=True, blank=True)
    was_migrated_by = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="migrated_analysis",
        null=True,
        blank=True,
    )
    customer_portal_access_sent_at = models.DateTimeField(null=True, blank=True)
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_analysis",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("analysis")
        verbose_name_plural = _("analyses")
        ordering = ("-created_at",)
        permissions = [("can_export_analyses", "Can export analyses")]

    def __str__(self):
        return f"Analysis {self.id}"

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
                    "Analysis must have a company before "
                    "setting required dynamic fields.",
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
                "analysis",
            ):
                invalid_fields.append(field.name)

        if invalid_fields:
            raise ValidationError(
                _(
                    "The following dynamic fields do not meet the requirements "
                    "(must belong to the same company, and "
                    "have module equal to 'customers' or 'analysis'): {}",
                ).format(", ".join(invalid_fields)),
            )

    def _get_latest_evolution(self):
        if not hasattr(self, "_latest_evolution"):
            self._latest_evolution = (
                self.logs.filter(type="evolution").order_by("-created_at").first()
            )
        return self._latest_evolution

    def _get_evolutions(self):
        if not hasattr(self, "_evolutions"):
            self._evolutions = self.logs.filter(type="evolution").order_by("created_at")
        return self._evolutions

    @property
    def current_stage(self):
        latest = self._get_latest_evolution()
        return latest.to_stage if latest else None

    @property
    def current_progress_percent(self):
        latest = self._get_latest_evolution()
        return latest.to_stage.progress_percent if latest else None

    @property
    def current_time_elapsed_days(self):
        return (timezone.now() - self.created_at).days

    @property
    def current_deadline_days(self):
        evolutions = self._get_evolutions()
        if not evolutions.exists():
            return sum(
                self.company.workflow_stages.filter(module="analysis").values_list(
                    "deadline_days",
                    flat=True,
                ),
            )
        return sum(ev.to_stage.deadline_days for ev in evolutions)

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
            f"?module=analysis&id={self.id}&key={self.key}"
        )


class AnalysisDynamicField(DynamicField):
    analysis_score = models.IntegerField(
        null=True,
        blank=True,
        help_text=_("Pontuação da análise"),
    )
    history = HistoricalRecords()

    class Meta:
        pass

    def save(self, *args, **kwargs):
        self.module = "analysis"
        super().save(*args, **kwargs)


@pghistory.track()
class AnalysisDynamicFieldValue(models.Model):
    analysis = models.ForeignKey(
        Analysis,
        on_delete=models.CASCADE,
        related_name="dynamic_values",
    )
    field = models.ForeignKey(
        DynamicField,
        on_delete=models.PROTECT,
        related_name="analysis_values",
    )
    value = models.TextField(
        null=True,
        blank=True,
    )  # Stores the actual value entered by/for the customer

    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_analysis_dynamic_field_values",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["analysis", "field"],
                name="unique_field_value_per_analysis",
            ),
        ]

    def __str__(self):
        return f"{self.analysis} - {self.field.name}: {self.value}"

    def save(self, *args, **kwargs):
        self.full_clean()  # Run validation before saving
        super().save(*args, **kwargs)

    def clean(self):
        # Ensure the field belongs to the customer's company
        if self.field.company != self.analysis.company:
            raise ValidationError(
                _("The dynamic field must belong to the analysis's company."),
            )

        # Validate value based on field type
        if self.field.type == "select" and self.value:
            valid_options = self.field.select_options
            if self.value not in valid_options:
                raise ValidationError(
                    _(
                        f"Value must be one of the predefined "
                        f"options: {', '.join(valid_options)}",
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


@pghistory.track()
class AnalysisAttachment(models.Model):
    name = models.CharField(max_length=255)
    file = models.FileField(upload_to="analysis_attachment/")
    analysis = models.ForeignKey(
        Analysis,
        on_delete=models.PROTECT,
        related_name="attachments",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()


@pghistory.track()
class AnalysisResponsibility(models.Model):
    """
    Model to represent the responsibility relationship between a User and an Analysis.
    Tracks which users are responsible for an analysis and who created the assignment.
    """

    analysis = models.ForeignKey(
        Analysis,
        on_delete=models.CASCADE,
        related_name="responsibilities",
        verbose_name=_("analysis"),
        help_text=_(
            "The analysis associated with this responsibility. "
            "Links to a specific user record.",
        ),
    )
    user = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="analysis_responsibilities",
        verbose_name=_("user"),
        help_text=_(
            "The user assigned as responsible for this analysis. "
            "Cannot be deleted while linked.",
        ),
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_analysis_responsibilities",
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
        verbose_name = _("analysis responsibility")
        verbose_name_plural = _("analysis responsibilities")
        constraints = [
            models.UniqueConstraint(
                fields=["analysis", "user"],
                name="unique_analysis_user_responsibility",
                violation_error_message=_(
                    "This user is already assigned as a responsible for this analysis.",
                ),
            ),
        ]

    def __str__(self):
        return f"Responsibility {self.id} - {self.user} for {self.analysis}"


@pghistory.track()
class AnalysisPartnership(models.Model):
    """
    Model to represent the partnership relationship
    between a CompanyPartner and an Analysis.
    """

    analysis = models.ForeignKey(
        Analysis,
        on_delete=models.CASCADE,
        related_name="partnerships",
        verbose_name=_("analysis"),
        help_text=_("The analysis associated with this partnership."),
    )
    company_partner = models.ForeignKey(
        CompanyPartner,
        on_delete=models.PROTECT,
        related_name="partner_analysis",
        verbose_name=_("company partner"),
        help_text=_("The company partner assigned as responsible for this analysis."),
    )
    responsible_contacts = models.ManyToManyField(
        CompanyPartnerContact,
        related_name="analysis_partnerships",
        verbose_name=_("responsible contacts"),
        help_text=_(
            "The responsible contacts of the partner "
            "assigned as responsible for this analysis.",
        ),
        blank=True,
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_analysis_partnerships",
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
        verbose_name = _("analysis partnership")
        verbose_name_plural = _("analysis partnerships")
        constraints = [
            models.UniqueConstraint(
                fields=["analysis", "company_partner"],
                name="unique_analysis_company_partner",
                violation_error_message=_(
                    "This company partner is already assigned to this analysis.",
                ),
            ),
        ]

    def __str__(self):
        return (
            f"Partnership {self.id} - {self.company_partner.name} "
            f"for Analysis {self.analysis.id}"
        )


@pghistory.track()
class AnalysisLog(models.Model):
    TYPE_CHOICES = [
        ("evolution", _("Evolution")),
        ("note", _("Note")),
    ]

    analysis = models.ForeignKey(
        Analysis,
        on_delete=models.CASCADE,
        related_name="logs",
        verbose_name=_("analysis"),
        help_text=_("The analysis associated with this log or note."),
    )
    from_stage = models.ForeignKey(
        WorkflowStage,
        on_delete=models.PROTECT,
        related_name="from_logs",
        blank=True,
        null=True,
        verbose_name=_("from stage"),
        help_text=_("The previous stage in the evolution."),
    )
    to_stage = models.ForeignKey(
        WorkflowStage,
        on_delete=models.PROTECT,
        related_name="to_logs",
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
        related_name="created_analysis_logs",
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
        verbose_name = _("analysis log")
        verbose_name_plural = _("analysis logs")
        ordering = ["-created_at"]

    def __str__(self):
        return f"AnalysisLog {self.id} - {self.type} for {self.analysis}"

    def save(self, *args, **kwargs):
        self.full_clean()  # Run validation before saving
        super().save(*args, **kwargs)

    def clean(self):
        super().clean()
        if self.type == "evolution":
            if not self.to_stage:
                raise ValidationError(_("For evolution type, to_stage must be filled."))
            is_first_evolution = not self.analysis.logs.filter(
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
                and self.from_stage != self.analysis._get_latest_evolution().to_stage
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
                AnalysisLog.objects.filter(
                    analysis=self.analysis,
                    to_stage=self.from_stage,
                )
                .order_by("-created_at")
                .first()
            )
        except AnalysisLog.DoesNotExist:
            return None


@pghistory.track()
class AnalysisApplication(models.Model):
    """
    Model to represent the relationship between a
    Customer and an Analysis via an application.
    """

    analysis = models.ForeignKey(
        Analysis,
        on_delete=models.CASCADE,
        related_name="applications",
        verbose_name=_("analysis"),
        help_text=_("The analysis associated with this application."),
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="analysis_applications",
        verbose_name=_("customer"),
        help_text=_("The customer associated with this analysis application."),
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_analysis_applications",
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
        verbose_name = _("analysis application")
        verbose_name_plural = _("analysis applications")
        constraints = [
            models.UniqueConstraint(
                fields=["analysis", "customer"],
                name="unique_analysis_customer_application",
                violation_error_message=_(
                    "This customer is already assigned as an "
                    "applicant for this company partner.",
                ),
            ),
        ]

    def __str__(self):
        return (
            f"Analysis Application {self.id} - {self.customer} for {self.analysis.id}"
        )
