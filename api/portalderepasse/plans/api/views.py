from dateutil.relativedelta import relativedelta
from django.utils import timezone
from django.utils.text import slugify
from django.utils.translation import gettext_lazy as _
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.mixins import UpdateModelMixin
from rest_framework.permissions import AllowAny
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from portalderepasse.plans.api.serializers import PlanSerializer
from portalderepasse.plans.api.serializers import SubscriptionCreateSerializer
from portalderepasse.plans.api.serializers import SubscriptionLogSerializer
from portalderepasse.plans.api.serializers import (
    SubscriptionScheduleSuspensionSerializer,
)
from portalderepasse.plans.api.serializers import SubscriptionSerializer
from portalderepasse.plans.api.serializers import SubscriptionUpdateSerializer
from portalderepasse.plans.filters import SubscriptionFilter
from portalderepasse.plans.models import Plan
from portalderepasse.plans.models import Subscription
from portalderepasse.plans.models import SubscriptionLog
from portalderepasse.plans.utils import interval_to_months
from portalderepasse.plans.validators import validate_subscription_not_expired
from portalderepasse.plans.validators import validate_subscription_not_suspended
from portalderepasse.plans.validators import (
    validate_subscription_without_scheduled_suspension,
)
from portalderepasse.utils.pagination import StandardResultsSetPagination
from portalderepasse.utils.permissions import IsSellerUser


class PlanViewSet(
    CreateModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    RetrieveModelMixin,
    GenericViewSet,
):
    queryset = Plan.objects.all()
    lookup_field = "id"
    serializer_class = PlanSerializer
    permission_classes = [IsSellerUser]

    def get_permissions(self):
        if self.action == "retrieve":
            self.permission_classes = [AllowAny]
        return super().get_permissions()

    def perform_create(self, serializer):
        name = serializer.validated_data.get("name", "")
        code = slugify(name)
        return serializer.save(code=code)

    def perform_update(self, serializer):
        name = serializer.validated_data.get("name", "")
        code = slugify(name)
        return serializer.save(code=code)


class SubscriptionViewSet(
    CreateModelMixin,
    ListModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    GenericViewSet,
):
    queryset = Subscription.objects.all()
    lookup_field = "id"
    serializer_class = SubscriptionSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = SubscriptionFilter

    def get_queryset(self):
        if self.request.user.is_seller or self.request.user.is_staff:
            return self.queryset.all()
        return self.queryset.filter(company__memberships__user=self.request.user)

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            permission_classes = [IsAuthenticated]
        else:
            permission_classes = [IsSellerUser]
        return [permission() for permission in permission_classes]

    def get_serializer_class(self):
        if self.action == "create":
            return SubscriptionCreateSerializer
        if self.action in ["update", "partial_update"]:
            return SubscriptionUpdateSerializer
        if self.action == "schedule_suspension":
            return SubscriptionScheduleSuspensionSerializer
        return SubscriptionSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        current_subscription = serializer.validated_data.get(
            "company",
        ).active_subscription
        if current_subscription:
            current_subscription.suspension_applied_at = timezone.now()
            current_subscription.save()

            SubscriptionLog.objects.create(
                subscription=current_subscription,
                company=serializer.validated_data.get("company"),
                user=self.request.user,
                action_flag=SubscriptionLog.Action.SUSPENDED,
                observations=_(
                    "Subscription suspended due to new subscription activation",
                ),
            )

        if current_subscription.plan == serializer.validated_data["plan_pricing"].plan:
            new_subscription = serializer.save(
                creator=self.request.user,
                total_amount_micros=serializer.validated_data[
                    "plan_pricing"
                ].total_amount_micros,
                is_customer_portal_available=current_subscription.is_customer_portal_available,
                is_analyze_module_available=current_subscription.is_analyze_module_available,
                is_contract_module_available=current_subscription.is_contract_module_available,
                is_user_quota_limited=current_subscription.is_user_quota_limited,
                user_quota_count=current_subscription.user_quota_count,
                is_contract_quota_limited=current_subscription.is_contract_quota_limited,
                contract_quota_count=current_subscription.contract_quota_count,
                is_storage_usage_quota_limited=current_subscription.is_storage_usage_quota_limited,
                storage_usage_quota_megabytes=current_subscription.storage_usage_quota_megabytes,
                is_email_sending_quota_limited=current_subscription.is_email_sending_quota_limited,
                email_sending_quota_count=current_subscription.email_sending_quota_count,
                is_whatsapp_sending_quota_limited=current_subscription.is_whatsapp_sending_quota_limited,
                whatsapp_sending_quota_count=current_subscription.whatsapp_sending_quota_count,
                next_renewal_at=str(
                    timezone.now()
                    + relativedelta(
                        months=interval_to_months[
                            serializer.validated_data["plan_pricing"].billing_interval
                        ],
                    ),
                ),
            )
        else:
            new_plan = serializer.validated_data["plan_pricing"].plan
            new_subscription = serializer.save(
                creator=self.request.user,
                total_amount_micros=serializer.validated_data[
                    "plan_pricing"
                ].total_amount_micros,
                is_customer_portal_available=new_plan.is_customer_portal_available,
                is_analyze_module_available=new_plan.is_analyze_module_available,
                is_contract_module_available=new_plan.is_contract_module_available,
                is_user_quota_limited=new_plan.is_user_quota_limited,
                user_quota_count=new_plan.user_quota_count,
                is_contract_quota_limited=new_plan.is_contract_quota_limited,
                contract_quota_count=new_plan.contract_quota_count,
                is_storage_usage_quota_limited=new_plan.is_storage_usage_quota_limited,
                storage_usage_quota_megabytes=new_plan.storage_usage_quota_megabytes,
                is_email_sending_quota_limited=new_plan.is_email_sending_quota_limited,
                email_sending_quota_count=new_plan.email_sending_quota_count,
                is_whatsapp_sending_quota_limited=new_plan.is_whatsapp_sending_quota_limited,
                whatsapp_sending_quota_count=new_plan.whatsapp_sending_quota_count,
                next_renewal_at=str(
                    timezone.now()
                    + relativedelta(
                        months=interval_to_months[
                            serializer.validated_data["plan_pricing"].billing_interval
                        ],
                    ),
                ),
            )

        SubscriptionLog.objects.create(
            subscription=new_subscription,
            company=serializer.validated_data.get("company"),
            user=self.request.user,
            action_flag=SubscriptionLog.Action.ACTIVATED,
        )

        return Response(
            SubscriptionSerializer(new_subscription).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"])
    def schedule_suspension(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        subscription = self.get_object()

        validate_subscription_not_suspended(subscription)
        validate_subscription_without_scheduled_suspension(subscription)
        validate_subscription_not_expired(subscription)

        # Replace daytime to be 23:59:59 in America/Sao_Paulo timezone
        subscription.suspension_scheduled_to = serializer.validated_data[
            "suspend_at"
        ].replace(
            microsecond=0,
            second=59,
            minute=59,
            hour=20,
        )
        subscription.suspension_requested_at = timezone.now()
        subscription.suspension_requested_by = request.user
        subscription.suspension_observations = serializer.validated_data.get(
            "observations",
        )
        subscription.save()

        SubscriptionLog.objects.create(
            subscription=subscription,
            company=subscription.company,
            user=request.user,
            action_flag=SubscriptionLog.Action.SCHEDULED_SUSPEND,
            observations=serializer.validated_data.get("observations"),
        )

        return Response(
            status=status.HTTP_200_OK,
            data=SubscriptionSerializer(subscription).data,
        )


class SubscriptionLogViewSet(
    ListModelMixin,
    GenericViewSet,
):
    queryset = SubscriptionLog.objects.all()
    serializer_class = SubscriptionLogSerializer
    permission_classes = [IsSellerUser]
    pagination_class = StandardResultsSetPagination
    filterset_fields = ["company"]
