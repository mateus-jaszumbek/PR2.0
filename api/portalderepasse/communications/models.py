import pghistory
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db import models
from django.utils.translation import gettext_lazy as _
from simple_history.models import HistoricalRecords

from portalderepasse.companies.models import Company

User = get_user_model()


class CommunicationTemplate(models.Model):
    MODULES = [
        ("analysis", _("Analysis")),
        ("contracts", _("Contracts")),
        ("customers", _("Customers")),
    ]

    code = models.SlugField(max_length=255)
    name = models.CharField(max_length=255)
    description = models.CharField(max_length=255)
    position = models.PositiveIntegerField(null=True, blank=True)
    module = models.CharField(max_length=50, choices=MODULES, null=True, blank=True)
    has_complete_implementation = models.BooleanField(default=False)
    is_active = models.BooleanField(default=False)
    is_mandatory = models.BooleanField(default=False)
    is_staff_communication = models.BooleanField(default=False)
    is_system_communication = models.BooleanField(default=False)
    staff_allowlist = models.ManyToManyField(User, blank=True)
    send_to_client = models.BooleanField(default=False)
    send_to_partner = models.BooleanField(default=False)
    send_to_responsible = models.BooleanField(default=False)
    is_whatsapp_supported = models.BooleanField(default=False)
    is_email_supported = models.BooleanField(default=False)
    is_notification_supported = models.BooleanField(default=False)
    is_whatsapp_active = models.BooleanField(default=False)
    is_email_active = models.BooleanField(default=False)
    is_notification_active = models.BooleanField(default=False)
    email_subject = models.TextField(null=True, blank=True)
    email_body = models.TextField(null=True, blank=True)
    whatsapp_body = models.TextField(null=True, blank=True)
    notification_body = models.TextField(null=True, blank=True)
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_template_communications",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["position", "name"]

    def __str__(self):
        return self.code

    def clean(self, *args, **kwargs):
        if self.is_active and not (
            self.send_to_client
            or self.send_to_partner
            or self.send_to_responsible
            or self.is_staff_communication
        ):
            raise ValidationError(_("You must select at least one recipient type."))

        if (
            self.is_active
            and not self.is_email_supported
            and not self.is_notification_supported
            and not self.is_whatsapp_supported
        ):
            raise ValidationError(
                _("You must support at least one communication channel."),
            )

        if self.is_notification_active and not self.is_notification_supported:
            raise ValidationError(_("You must support notification to activate it."))

        if self.is_email_active and not self.is_email_supported:
            raise ValidationError(_("You must support email to activate it."))

        if self.is_whatsapp_active and not self.is_whatsapp_supported:
            raise ValidationError(_("You must support whatsapp to activate it."))

        if not (self.is_mandatory or self.is_staff_communication):
            if self.is_email_active and not self.email_body:
                raise ValidationError(_("Email body is required when email is active."))

            if self.is_whatsapp_active and not self.whatsapp_body:
                raise ValidationError(
                    _("Whatsapp body is required when whatsapp is active."),
                )

            if self.is_notification_active and not self.notification_body:
                raise ValidationError(
                    _("Notification body is required when notification is active."),
                )

        super().clean(*args, **kwargs)


@pghistory.track()
class Communication(models.Model):
    MODULES = [
        ("analysis", _("Analysis")),
        ("contracts", _("Contracts")),
        ("customers", _("Customers")),
    ]

    code = models.SlugField(max_length=255)
    name = models.CharField(max_length=255)
    description = models.CharField(max_length=255)
    position = models.PositiveIntegerField(null=True, blank=True)
    module = models.CharField(max_length=50, choices=MODULES, null=True, blank=True)
    has_complete_implementation = models.BooleanField(default=False)
    is_active = models.BooleanField(default=False)
    is_mandatory = models.BooleanField(default=False)
    is_staff_communication = models.BooleanField(default=False)
    is_system_communication = models.BooleanField(default=False)
    staff_allowlist = models.ManyToManyField(User, blank=True)
    send_to_client = models.BooleanField(default=False)
    send_to_partner = models.BooleanField(default=False)
    send_to_responsible = models.BooleanField(default=False)
    is_whatsapp_supported = models.BooleanField(default=False)
    is_email_supported = models.BooleanField(default=False)
    is_notification_supported = models.BooleanField(default=False)
    is_whatsapp_active = models.BooleanField(default=False)
    is_email_active = models.BooleanField(default=False)
    is_notification_active = models.BooleanField(default=False)
    email_subject = models.TextField(null=True, blank=True)
    email_body = models.TextField(null=True, blank=True)
    whatsapp_body = models.TextField(null=True, blank=True)
    notification_body = models.TextField(null=True, blank=True)
    template = models.ForeignKey(
        CommunicationTemplate,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="communications",
        null=True,
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_communications",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        ordering = ["position", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["company", "name"],
                name="unique_communication_name_per_company",
            ),
            models.UniqueConstraint(
                fields=["company", "code"],
                name="unique_communication_code_per_company",
            ),
        ]

    def __str__(self):
        return self.code

    def clean(self, *args, **kwargs):
        if self.is_active and not (
            self.send_to_client
            or self.send_to_partner
            or self.send_to_responsible
            or self.is_staff_communication
        ):
            raise ValidationError(_("You must select at least one recipient type."))

        if (
            self.is_active
            and not self.is_email_supported
            and not self.is_notification_supported
            and not self.is_whatsapp_supported
        ):
            raise ValidationError(
                _("You must support at least one communication channel."),
            )

        if self.is_notification_active and not self.is_notification_supported:
            raise ValidationError(_("You must support notification to activate it."))

        if self.is_email_active and not self.is_email_supported:
            raise ValidationError(_("You must support email to activate it."))

        if self.is_whatsapp_active and not self.is_whatsapp_supported:
            raise ValidationError(_("You must support whatsapp to activate it."))

        if not (self.is_mandatory or self.is_staff_communication):
            if self.is_email_active and not self.email_body:
                raise ValidationError(_("Email body is required when email is active."))

            if self.is_whatsapp_active and not self.whatsapp_body:
                raise ValidationError(
                    _("Whatsapp body is required when whatsapp is active."),
                )

            if self.is_notification_active and not self.notification_body:
                raise ValidationError(
                    _("Notification body is required when notification is active."),
                )

        super().clean(*args, **kwargs)
