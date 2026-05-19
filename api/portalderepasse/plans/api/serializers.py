from django.contrib.auth import get_user_model
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from portalderepasse.plans.models import Plan
from portalderepasse.plans.models import PlanPricing
from portalderepasse.plans.models import Subscription
from portalderepasse.plans.models import SubscriptionLog

User = get_user_model()


class SimpleUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "name",
            "email",
        ]


class PlanPricingSerializer(serializers.ModelSerializer):
    plan = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = PlanPricing
        fields = [
            "id",
            "plan",
            "total_amount_micros",
            "billing_interval",
            "created_at",
            "updated_at",
        ]


class PlanSerializer(serializers.ModelSerializer):
    pricings = PlanPricingSerializer(many=True)

    class Meta:
        model = Plan
        fields = [
            "id",
            "name",
            "description",
            "pricings",
            "is_customer_portal_available",
            "is_analyze_module_available",
            "is_contract_module_available",
            "is_user_quota_limited",
            "user_quota_count",
            "is_contract_quota_limited",
            "contract_quota_count",
            "is_storage_usage_quota_limited",
            "storage_usage_quota_megabytes",
            "is_email_sending_quota_limited",
            "email_sending_quota_count",
            "is_whatsapp_sending_quota_limited",
            "whatsapp_sending_quota_count",
            "created_at",
            "updated_at",
        ]

    def create(self, validated_data):
        pricings_data = validated_data.pop("pricings")

        plan = Plan.objects.create(**validated_data)

        for pricing_data in pricings_data:
            PlanPricing.objects.create(
                plan=plan,
                **pricing_data,
            )

        return plan

    def update(self, instance, validated_data):
        pricings_data = validated_data.pop("pricings")

        for pricing_data in pricings_data:
            try:
                pricing = instance.pricings.get(
                    billing_interval=pricing_data.get("billing_interval", None),
                )
                for attr, value in pricing_data.items():
                    setattr(pricing, attr, value)
                pricing.save()

            except PlanPricing.DoesNotExist:
                PlanPricing.objects.create(plan=instance, **pricing_data)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()
        return instance


class SubscriptionSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)
    plan_pricing = PlanPricingSerializer()
    suspension_applied_at = serializers.DateTimeField(read_only=True)
    suspension_scheduled_to = serializers.DateTimeField(read_only=True)
    suspension_requested_at = serializers.DateTimeField(read_only=True)
    suspension_requested_by = SimpleUserSerializer(read_only=True)
    suspension_cancelled_at = serializers.DateTimeField(read_only=True)
    suspension_observations = serializers.CharField(read_only=True)
    is_active = serializers.SerializerMethodField()
    next_renewal_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = Subscription
        fields = [
            "id",
            "company",
            "plan",
            "plan_pricing",
            "total_amount_micros",
            "total_discount_micros",
            "unit_installment_micros",
            "installments_count",
            "valid_until",
            "suspension_applied_at",
            "suspension_scheduled_to",
            "suspension_requested_at",
            "suspension_requested_by",
            "suspension_cancelled_at",
            "suspension_observations",
            "is_active",
            "next_renewal_at",
            "is_customer_portal_available",
            "is_analyze_module_available",
            "is_contract_module_available",
            "is_user_quota_limited",
            "user_quota_count",
            "is_contract_quota_limited",
            "contract_quota_count",
            "is_storage_usage_quota_limited",
            "storage_usage_quota_megabytes",
            "is_email_sending_quota_limited",
            "email_sending_quota_count",
            "is_whatsapp_sending_quota_limited",
            "whatsapp_sending_quota_count",
            "created_at",
            "updated_at",
        ]

    def get_is_active(self, obj):
        return obj.is_active


class SubscriptionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subscription
        fields = [
            "company",
            "plan_pricing",
            "total_discount_micros",
            "installments_count",
            "valid_until",
        ]
        extra_kwargs = {
            "company": {"required": True},
            "plan_pricing": {"required": True},
            "total_discount_micros": {"required": True},
            "installments_count": {"required": True},
            "valid_until": {"required": True},
        }

    def validate_valid_until(self, value):
        if value and value < timezone.now():
            raise serializers.ValidationError(
                _("The valid until date cannot be in the past."),
            )
        return value


class SubscriptionUpdateSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)
    plan_pricing = PlanPricingSerializer(read_only=True)
    suspension_applied_at = serializers.DateTimeField(read_only=True)
    suspension_scheduled_to = serializers.DateTimeField(read_only=True)
    suspension_requested_at = serializers.DateTimeField(read_only=True)
    suspension_requested_by = SimpleUserSerializer(read_only=True)
    suspension_cancelled_at = serializers.DateTimeField(read_only=True)
    suspension_observations = serializers.CharField(read_only=True)
    is_active = serializers.SerializerMethodField()
    next_renewal_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = Subscription
        fields = [
            "id",
            "company",
            "plan",
            "plan_pricing",
            "total_amount_micros",
            "total_discount_micros",
            "unit_installment_micros",
            "installments_count",
            "valid_until",
            "suspension_applied_at",
            "suspension_scheduled_to",
            "suspension_requested_at",
            "suspension_requested_by",
            "suspension_cancelled_at",
            "suspension_observations",
            "is_active",
            "next_renewal_at",
            "created_at",
            "updated_at",
        ]

    def get_is_active(self, obj):
        return obj.is_active


class SubscriptionScheduleSuspensionSerializer(serializers.ModelSerializer):
    suspend_at = serializers.DateTimeField()
    observations = serializers.CharField()

    class Meta:
        model = Subscription
        fields = [
            "suspend_at",
            "observations",
        ]

    def validate_suspend_at(self, value):
        if value < timezone.now():
            raise serializers.ValidationError(
                _("Suspension datetime must be in the future."),
            )
        return value


class SubscriptionLogSerializer(serializers.ModelSerializer):
    subscription = SubscriptionSerializer(read_only=True)
    user = SimpleUserSerializer(read_only=True)

    class Meta:
        model = SubscriptionLog
        fields = [
            "id",
            "subscription",
            "company",
            "user",
            "action_flag",
            "action_time",
            "observations",
        ]
