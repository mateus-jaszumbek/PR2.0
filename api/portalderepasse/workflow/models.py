import pghistory
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator
from django.core.validators import MinValueValidator
from django.db import models
from django.utils.text import slugify
from django.utils.translation import gettext_lazy as _
from simple_history.models import HistoricalRecords

from portalderepasse.communications.models import Communication
from portalderepasse.communications.models import CommunicationTemplate
from portalderepasse.companies.models import Company

User = get_user_model()


@pghistory.track()
class WorkflowGroupTemplate(models.Model):
    MODULES = [
        ("analysis", _("Analysis")),
        ("contracts", _("Contracts")),
    ]

    name = models.TextField()
    code = models.SlugField(max_length=255)
    position = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)
    module = models.CharField(max_length=50, choices=MODULES)
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_workflow_group_templates",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "module"],
                name="unique_group_template_name_per_module",
            ),
            models.UniqueConstraint(
                fields=["code", "module"],
                name="unique_group_template_code_per_module",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ID {self.id}"

    def save(self, *args, **kwargs):
        if not self.code:
            max_length = self._meta.get_field("code").max_length or 255
            self.code = slugify(self.name)[:max_length]
        super().save(*args, **kwargs)


@pghistory.track()
class WorkflowGroup(models.Model):
    MODULES = [
        ("analysis", _("Analysis")),
        ("contracts", _("Contracts")),
    ]

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="workflow_groups",
    )
    name = models.TextField()
    code = models.SlugField(max_length=255)
    template = models.ForeignKey(
        WorkflowGroupTemplate,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    position = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)
    module = models.CharField(max_length=50, choices=MODULES)
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_workflow_groups",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(
                fields=["company", "template"],
                name="unique_workflow_group_template_per_company",
            ),
            models.UniqueConstraint(
                fields=["company", "name", "module"],
                name="unique_workflow_group_name_per_company_per_module",
            ),
            models.UniqueConstraint(
                fields=["company", "code", "module"],
                name="unique_workflow_group_code_per_company_per_module",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ID {self.pk or 'None'}"

    def save(self, *args, **kwargs):
        if not self.code:
            max_length = self._meta.get_field("code").max_length or 255
            self.code = slugify(self.name)[:max_length]
        super().save(*args, **kwargs)


@pghistory.track()
class WorkflowStageTemplate(models.Model):
    MODULES = [
        ("analysis", _("Analysis")),
        ("contracts", _("Contracts")),
    ]

    name = models.TextField()
    code = models.SlugField(max_length=255)
    description = models.TextField(null=True, blank=True)
    deadline_days = models.PositiveIntegerField(default=0)
    progress_percent = models.PositiveSmallIntegerField(
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    validations = models.JSONField(
        null=True,
        blank=True,
        help_text="Configurations for validations (e.g., required fields, conditions)",
    )
    communications = models.ManyToManyField(
        CommunicationTemplate,
        related_name="workflow_stage_templates",
    )
    module = models.CharField(max_length=50, choices=MODULES)
    group_template = models.ForeignKey(
        WorkflowGroupTemplate,
        on_delete=models.PROTECT,
        related_name="stage_templates",
    )
    position = models.PositiveIntegerField()
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_workflow_stage_templates",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(
                fields=["name", "module"],
                name="unique_stage_template_name_per_module",
            ),
            models.UniqueConstraint(
                fields=["code", "module"],
                name="unique_stage_template_code_per_module",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ID {self.id}"

    def save(self, *args, **kwargs):
        if not self.code:
            max_length = self._meta.get_field("code").max_length or 255
            self.code = slugify(self.name)[:max_length]
        super().save(*args, **kwargs)

    def clean(self):
        if self.group_template.module != self.module:
            raise ValidationError(
                _("The stage's module must match the group's module."),
            )


@pghistory.track()
class WorkflowStage(models.Model):
    MODULES = [
        ("analysis", _("Analysis")),
        ("contracts", _("Contracts")),
    ]

    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="workflow_stages",
    )
    name = models.TextField()
    code = models.SlugField(max_length=255)
    description = models.TextField(null=True, blank=True)
    deadline_days = models.PositiveIntegerField(default=0)
    progress_percent = models.PositiveSmallIntegerField(
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    validations = models.JSONField(
        null=True,
        blank=True,
        help_text="Configurations for validations (e.g., required fields, conditions)",
    )
    communications = models.ManyToManyField(
        Communication,
        related_name="workflow_stages",
        blank=True,
    )
    template = models.ForeignKey(
        WorkflowStageTemplate,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    module = models.CharField(max_length=50, choices=MODULES)
    group = models.ForeignKey(
        WorkflowGroup,
        on_delete=models.PROTECT,
        related_name="stages",
    )
    position = models.PositiveIntegerField()
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_workflow_stages",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position"]
        constraints = [
            models.UniqueConstraint(
                fields=["template", "company"],
                name="unique_stage_template_per_company",
            ),
            models.UniqueConstraint(
                fields=["name", "module", "company"],
                name="unique_stage_name_per_module_per_company",
            ),
            models.UniqueConstraint(
                fields=["code", "module", "company"],
                name="unique_stage_code_per_module_per_company",
            ),
        ]

    def __str__(self):
        return f"{self.name} - ID {self.id}"

    def save(self, *args, **kwargs):
        if not self.code:
            max_length = self._meta.get_field("code").max_length or 255
            self.code = slugify(self.name)[:max_length]
        super().save(*args, **kwargs)

    def clean(self):
        if self.group.module != self.module:
            raise ValidationError(
                _("The stage's module must match the group's module."),
            )
