import smtplib
import uuid
from contextlib import suppress

from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.db import IntegrityError
from django.db import transaction
from django.db.models import ProtectedError
from django.template.loader import get_template
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from rest_framework import mixins
from rest_framework import permissions
from rest_framework import serializers
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import DestroyModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.mixins import UpdateModelMixin
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from portalderepasse.analysis.models import AnalysisPartnership
from portalderepasse.companies.api.serializers import CompanyInviteRetrieveSerializer
from portalderepasse.companies.api.serializers import CompanyInviteSerializer
from portalderepasse.companies.api.serializers import CompanyPartnerCreateSerializer
from portalderepasse.companies.api.serializers import CompanyPartnerSerializer
from portalderepasse.companies.api.serializers import CompanyRetrieveSerializer
from portalderepasse.companies.api.serializers import CompanySerializer
from portalderepasse.companies.api.serializers import CompleteCompanyInviteSerializer
from portalderepasse.companies.models import Company
from portalderepasse.companies.models import CompanyInvite
from portalderepasse.companies.models import CompanyPartner
from portalderepasse.companies.models import Membership
from portalderepasse.plans.validators import validate_subscription_user_quota_count
from portalderepasse.users.validators import validate_company_groups
from portalderepasse.users.validators import validate_non_existing_registration_invite
from portalderepasse.users.validators import validate_non_existing_user
from portalderepasse.users.validators import validate_non_staff_permissions
from portalderepasse.utils.pagination import StandardResultsSetPagination
from portalderepasse.utils.permissions import IsCompanyAdminOrHasDjangoPermission
from portalderepasse.workflow.validators import (
    validate_workflow_stage_belong_to_company,
)

User = get_user_model()


class CompanyViewSet(
    RetrieveModelMixin,
    ListModelMixin,
    UpdateModelMixin,
    GenericViewSet,
):
    queryset = Company.objects.all()
    serializer_class = CompanySerializer
    permission_classes = [IsCompanyAdminOrHasDjangoPermission]

    def get_queryset(self):
        if self.request.user.is_seller or self.request.user.is_staff:
            return Company.objects.all()
        return Company.objects.filter(members=self.request.user)

    def get_serializer_class(self):
        if self.action == "retrieve":
            return CompanyRetrieveSerializer
        return CompanySerializer

    def perform_update(self, serializer):
        company = self.get_object()

        if last_analysis_stage := serializer.validated_data.get("last_analysis_stage"):
            validate_workflow_stage_belong_to_company(
                stage=last_analysis_stage,
                company=company,
                module="analysis",
            )

        if last_contracts_stage := serializer.validated_data.get(
            "last_contracts_stage",
        ):
            validate_workflow_stage_belong_to_company(
                stage=last_contracts_stage,
                company=company,
                module="contracts",
            )

        serializer.save()


class CompanyInviteViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    queryset = CompanyInvite.objects.all()
    serializer_class = CompanyInviteSerializer
    lookup_field = "key"
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.action == "complete":
            return CompleteCompanyInviteSerializer
        if self.action == "retrieve":
            return CompanyInviteRetrieveSerializer
        return CompanyInviteSerializer

    def get_permissions(self):
        if self.action in ["complete", "retrieve"]:
            permission_classes = [permissions.AllowAny]
        else:
            permission_classes = [IsCompanyAdminOrHasDjangoPermission]
        return [permission() for permission in permission_classes]

    def perform_destroy(self, instance):
        if instance.user:
            raise ValidationError(
                {"detail": _("You cannot delete an invite that was finalized")},
            )
        instance.delete()

    def get_queryset(self):
        if self.request.user.is_authenticated:
            if self.request.user.is_seller or self.request.user.is_staff:
                return CompanyInvite.objects.filter(user__isnull=True)
            return CompanyInvite.objects.filter(
                company=self.request.user.membership.company,
                user__isnull=True,
            )
        pk = self.kwargs.get(self.lookup_field)
        if pk:
            try:
                uuid.UUID(str(pk))
                return CompanyInvite.objects.filter(key=pk)
            except ValueError:
                pass
        return CompanyInvite.objects.none()

    def perform_create(self, serializer):
        validate_subscription_user_quota_count(
            company=self.request.user.membership.company,
        )
        validate_company_groups(
            groups=serializer.validated_data.get("groups", []),
            company=self.request.user.membership.company,
        )
        validate_non_staff_permissions(
            permissions=serializer.validated_data.get("user_permissions", []),
        )
        validate_non_existing_user(
            email=serializer.validated_data.get("email"),
            phone=serializer.validated_data.get("phone"),
            cpf=serializer.validated_data.get("cpf"),
        )
        validate_non_existing_registration_invite(
            email=serializer.validated_data.get("email"),
            phone=serializer.validated_data.get("phone"),
        )

        invite = serializer.save(
            creator=self.request.user,
            company=self.request.user.membership.company,
        )
        # Send email to the invitee
        context = {
            "invite": invite,
        }
        message = render_to_string("emails/company_invites/invited_user.txt", context)
        html_message = get_template("emails/company_invites/invited_user.html").render(
            context,
        )

        with suppress(smtplib.SMTPException):
            send_mail(
                subject=_("Account activation Portal de Repasse."),
                recipient_list=[invite.email],
                fail_silently=False,
                message=message,
                from_email=None,
                html_message=html_message,
            )

    @action(detail=True, methods=["post"])
    def complete(self, request, *args, **kwargs):
        company_invite = self.get_object()
        if company_invite.user:
            raise ValidationError({"detail": _("Invite already completed")})
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            raise ValidationError(serializer.errors)

        serializer.validated_data["name"] = serializer.validated_data.get(
            "name",
            company_invite.name,
        )
        serializer.validated_data["email"] = serializer.validated_data.get(
            "email",
            company_invite.email,
        )
        serializer.validated_data["phone"] = serializer.validated_data.get(
            "phone",
            company_invite.phone or None,
        )
        serializer.validated_data["cpf"] = serializer.validated_data.get(
            "cpf",
            company_invite.cpf,
        )

        validate_non_existing_user(
            email=serializer.validated_data.get("email"),
            phone=serializer.validated_data.get("phone"),
            cpf=serializer.validated_data.get("cpf"),
        )

        try:
            with transaction.atomic():
                user = User.objects.create_user(
                    **serializer.validated_data,
                    # User end up accessing the invite
                    # email to complete his registration
                    verified_email=True,
                    verified_email_at=timezone.now(),
                )
                user.groups.set(list(company_invite.groups.all()))
                user.user_permissions.set(list(company_invite.user_permissions.all()))
                user.save()

                Membership.objects.create(
                    user=user,
                    company=company_invite.company,
                    is_admin=company_invite.is_admin,
                    own_data_only=company_invite.own_data_only,
                )

                company_invite.user = user
                company_invite.date_joined = user.date_joined
                company_invite.cpf = user.cpf
                company_invite.name = user.name
                company_invite.email = user.email
                company_invite.phone = user.phone
                company_invite.save()

                return Response({"detail": "Invite completed"})
        except IntegrityError as e:
            raise ValidationError({"detail": _("Cannot complete invite")}) from e


class CompanyPartnerViewSet(
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.ListModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = CompanyPartner.objects.all()
    serializer_class = CompanyPartnerSerializer
    pagination_class = StandardResultsSetPagination
    permission_classes = [IsCompanyAdminOrHasDjangoPermission]
    search_fields = ["name", "email", "phone"]

    def get_serializer_class(self):
        if self.action in ["create", "list", "retrieve", "update", "partial_update"]:
            return CompanyPartnerCreateSerializer
        return CompanyPartnerSerializer

    def get_queryset(self):
        if self.request.user.is_authenticated:
            if self.request.user.is_seller or self.request.user.is_staff:
                return CompanyPartner.objects.all()
            return CompanyPartner.objects.filter(
                company=self.request.user.membership.company,
            )
        return CompanyPartner.objects.none()

    def perform_create(self, serializer):
        serializer.save(
            company=self.request.user.membership.company,
            creator=self.request.user,
        )

    def perform_destroy(self, instance):
        # Check if the CompanyPartner is linked to any Analysis via AnalysisPartnership
        if AnalysisPartnership.objects.filter(company_partner=instance).exists():
            raise serializers.ValidationError(
                {
                    "detail": f"Cannot delete CompanyPartner '{instance}' "
                    f"because it is linked to one or more Analysis records.",
                },
            )

        try:
            instance.delete()
        except ProtectedError as e:
            raise serializers.ValidationError({"detail": str(e)})
