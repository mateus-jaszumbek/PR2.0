import pghistory
from django.contrib.auth import get_user_model
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from simple_history.models import HistoricalRecords

from portalderepasse.companies.models import Company
from portalderepasse.plans.text_choices import BillingInterval

User = get_user_model()


@pghistory.track()
class Plan(models.Model):
    code = models.SlugField(max_length=255)
    name = models.CharField(max_length=255)
    description = models.CharField(max_length=1023, blank=True)
    is_customer_portal_available = models.BooleanField(default=False)
    is_analyze_module_available = models.BooleanField(default=False)
    is_contract_module_available = models.BooleanField(default=False)

    is_user_quota_limited = models.BooleanField(default=True)
    user_quota_count = models.IntegerField(default=1)
    is_contract_quota_limited = models.BooleanField(default=True)
    contract_quota_count = models.IntegerField(default=0)
    is_storage_usage_quota_limited = models.BooleanField(default=True)
    storage_usage_quota_megabytes = models.IntegerField(default=0)
    is_email_sending_quota_limited = models.BooleanField(default=True)
    email_sending_quota_count = models.IntegerField(default=0)
    is_whatsapp_sending_quota_limited = models.BooleanField(default=True)
    whatsapp_sending_quota_count = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("plan")
        verbose_name_plural = _("plans")

    def __str__(self):
        return f"{self.code}"


@pghistory.track()
class PlanPricing(models.Model):
    plan = models.ForeignKey(
        Plan,
        on_delete=models.PROTECT,
        related_name="pricings",
    )
    total_amount_micros = models.PositiveBigIntegerField()
    billing_interval = models.CharField(choices=BillingInterval, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("plan pricing")
        verbose_name_plural = _("plan pricings")
        constraints = [
            models.UniqueConstraint(
                "plan",
                "billing_interval",
                name="unique_plan_billing_interval",
            ),
        ]

    def __str__(self):
        return f"{self.plan.code} - {self.billing_interval}"


@pghistory.track()
class Subscription(models.Model):
    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="subscriptions",
    )
    plan_pricing = models.ForeignKey(
        PlanPricing,
        on_delete=models.PROTECT,
        related_name="subscriptions",
    )
    total_amount_micros = models.PositiveBigIntegerField()
    total_discount_micros = models.PositiveBigIntegerField(default=0)
    unit_installment_micros = models.PositiveBigIntegerField(null=True, blank=True)
    installments_count = models.PositiveSmallIntegerField(default=1)
    valid_until = models.DateTimeField(null=True, blank=True)
    is_customer_portal_available = models.BooleanField(default=False)
    is_analyze_module_available = models.BooleanField(default=False)
    is_contract_module_available = models.BooleanField(default=False)

    is_user_quota_limited = models.BooleanField(default=True)
    user_quota_count = models.IntegerField(default=1)
    is_contract_quota_limited = models.BooleanField(default=True)
    contract_quota_count = models.IntegerField(default=0)
    is_storage_usage_quota_limited = models.BooleanField(default=True)
    storage_usage_quota_megabytes = models.IntegerField(default=0)
    is_email_sending_quota_limited = models.BooleanField(default=True)
    email_sending_quota_count = models.IntegerField(default=0)
    is_whatsapp_sending_quota_limited = models.BooleanField(default=True)
    whatsapp_sending_quota_count = models.IntegerField(default=0)

    next_renewal_at = models.DateTimeField(null=True, blank=True)
    suspension_applied_at = models.DateTimeField(null=True, blank=True)
    suspension_scheduled_to = models.DateTimeField(null=True, blank=True)
    suspension_requested_at = models.DateTimeField(null=True, blank=True)
    suspension_requested_by = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="subscription_suspension_requests",
        null=True,
        blank=True,
    )
    suspension_cancelled_at = models.DateTimeField(null=True, blank=True)
    suspension_observations = models.CharField(max_length=1023, null=True, blank=True)
    suspension_task_code = models.CharField(max_length=255, null=True, blank=True)
    creator = models.ForeignKey(User, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("subscription")
        verbose_name_plural = _("subscriptions")
        ordering = ("-created_at",)
        permissions = [("can_schedule_suspension", "Can schedule suspension")]

    def __str__(self):
        return f"Subscription {self.id}"

    @property
    def is_active(self):
        return not self.is_expired and not self.is_suspended

    @property
    def is_expired(self):
        return self.valid_until and self.valid_until < timezone.now()

    @property
    def is_suspended(self):
        return bool(self.suspension_applied_at)

    @property
    def is_suspension_scheduled(self):
        return (
            self.suspension_scheduled_to
            and not self.suspension_applied_at
            and not self.suspension_cancelled_at
        )

    @property
    def plan(self):
        return self.plan_pricing.plan


class SubscriptionLog(models.Model):
    class Action(models.TextChoices):
        ACTIVATED = "activated", _("Activated")
        RENEWED = "renewed", _("Renewed")
        FINISHED = "finished", _("Finished")
        SUSPENDED = "suspended", _("Suspended")
        SCHEDULED_SUSPEND = "scheduled_suspend", _("Scheduled Suspend")
        UPDATED = "updated", _("Updated")

    subscription = models.ForeignKey(
        Subscription,
        on_delete=models.CASCADE,
        related_name="logs",
    )
    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name="subscription_logs",
    )
    user = models.ForeignKey(
        User,
        models.CASCADE,
    )
    action_flag = models.CharField(choices=Action)
    action_time = models.DateTimeField(
        default=timezone.now,
        editable=False,
    )
    observations = models.CharField(max_length=1023, null=True, blank=True)

    class Meta:
        verbose_name = _("subscription_log")
        verbose_name_plural = _("subscription_logs")
        ordering = ("-action_time",)
