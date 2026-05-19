from django.contrib import admin

from portalderepasse.plans.models import Plan
from portalderepasse.plans.models import PlanPricing
from portalderepasse.plans.models import Subscription
from portalderepasse.plans.models import SubscriptionLog


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "code",
        "name",
        "description",
        "is_customer_portal_available",
        "is_analyze_module_available",
        "is_contract_module_available",
    ]


@admin.register(PlanPricing)
class PlanPricingAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "plan__code",
        "total_amount_micros",
        "billing_interval",
    ]
    list_filter = [
        "plan__code",
    ]


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "company__full_name",
        "total_amount_micros",
        "total_discount_micros",
        "unit_installment_micros",
        "installments_count",
        "valid_until",
        "next_renewal_at",
        "is_active",
        "is_expired",
    ]
    list_filter = [
        "company__full_name",
    ]


@admin.register(SubscriptionLog)
class SubscriptionLogAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "subscription",
        "company__full_name",
        "user__name",
        "action_flag",
        "action_time",
        "observations",
    ]
