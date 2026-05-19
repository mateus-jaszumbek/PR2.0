import smtplib
from contextlib import suppress

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.template.loader import get_template
from django.template.loader import render_to_string
from django.utils import crypto
from django.utils import timezone
from django.utils.translation import gettext as _
from djoser import signals
from djoser.views import UserViewSet
from rest_framework import permissions
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import DestroyModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.mixins import UpdateModelMixin
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from portalderepasse.communications.utils import is_email_communication_active
from portalderepasse.companies.validators import validate_non_existing_company_invite
from portalderepasse.users.api.serializers import GroupCreateSerializer
from portalderepasse.users.api.serializers import GroupListSerializer
from portalderepasse.users.api.serializers import GroupSerializer
from portalderepasse.users.api.serializers import GroupUpdateSerializer
from portalderepasse.users.api.serializers import ListRegistrationInviteSerializer
from portalderepasse.users.api.serializers import PermissionModuleSerializer
from portalderepasse.users.api.serializers import (
    RegistrationInviteNotifyByWhatsappSerializer,
)
from portalderepasse.users.api.serializers import RegistrationInviteSerializer
from portalderepasse.users.api.serializers import RetrieveRegistrationInviteSerializer
from portalderepasse.users.api.serializers import UpdateRegistrationInviteSerializer
from portalderepasse.users.api.serializers import UserRetrieveSerializer
from portalderepasse.users.api.serializers import UserVerifyEmailConfirmSerializer
from portalderepasse.users.api.serializers import UserVerifyEmailSerializer
from portalderepasse.users.models import Group
from portalderepasse.users.models import PermissionModule
from portalderepasse.users.models import RegistrationInvite
from portalderepasse.users.validators import validate_email_already_verified
from portalderepasse.users.validators import validate_existing_plan_pricing
from portalderepasse.users.validators import validate_non_existing_company_group
from portalderepasse.users.validators import validate_non_existing_user
from portalderepasse.users.validators import validate_non_staff_permissions
from portalderepasse.utils.permissions import IsCompanyAdmin
from portalderepasse.utils.permissions import IsCompanyAdminOrHasDjangoPermission
from portalderepasse.utils.permissions import IsSellerUser

User = get_user_model()


class CustomUserViewSet(UserViewSet):
    def get_queryset(self):
        queryset = super().get_queryset()
        return queryset.filter(
            membership__company=self.request.user.membership.company,
            is_active=True,
        )

    def get_serializer_class(self):
        if self.action == "retrieve":
            return UserRetrieveSerializer
        if self.action == "verify_email":
            return UserVerifyEmailSerializer
        if self.action == "verify_email_confirm":
            return UserVerifyEmailConfirmSerializer
        return super().get_serializer_class()

    def get_permissions(self):
        if self.action == "retrieve":
            self.permission_classes = [IsCompanyAdminOrHasDjangoPermission]
        if self.action in ["update", "partial_update"]:
            self.permission_classes = [IsCompanyAdminOrHasDjangoPermission]
        return super().get_permissions()

    def perform_create(self, serializer, *args, **kwargs):
        invite = RegistrationInvite.objects.get(
            key=serializer.validated_data["registration_invite"].key,
        )
        validate_existing_plan_pricing(invite.plan, invite.billing_interval)

        user = serializer.save()

        if str(invite.email_key) == self.request.query_params.get("email_key"):
            user.verified_email = True
            user.verified_email_at = timezone.now()
            user.save()
        else:
            user.email_otp_code = crypto.get_random_string(6, "0123456789")
            user.email_otp_code_sent_at = timezone.now()
            user.save()

            context = {
                "frontend_url": f"{settings.FRONTEND_URL}/validar-email/"
                f"?otp_code={user.email_otp_code}",
            }
            message = render_to_string("emails/users/verify_email.txt", context)
            html_message = get_template("emails/users/verify_email.html").render(
                context,
            )

            with suppress(smtplib.SMTPException):
                send_mail(
                    subject=_("Email verify Portal de Repasse."),
                    recipient_list=[user.email],
                    fail_silently=False,
                    message=message,
                    from_email=None,
                    html_message=html_message,
                )

    def perform_update(self, serializer, *args, **kwargs):
        if not self.request.user.is_staff:
            validate_non_staff_permissions(
                serializer.validated_data.get("user_permissions", []),
            )

        super().perform_update(serializer, *args, **kwargs)
        user = serializer.instance

        signals.user_updated.send(
            sender=self.__class__,
            user=user,
            request=self.request,
        )

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.deleted_at = timezone.now()
        instance.deleted_by = self.request.user
        instance.save()

    @action(
        ["post"],
        detail=False,
        name="Verify email",
        description="Verify user email address",
    )
    def verify_email(self, request, *args, **kwargs):
        validate_email_already_verified(request.user)

        if is_email_communication_active("verify-email", is_mandatory=True):
            request.user.email_otp_code = crypto.get_random_string(6, "0123456789")
            request.user.email_otp_code_sent_at = timezone.now()
            request.user.save()

            context = {
                "frontend_url": f"{settings.FRONTEND_URL}"
                f"/validar-email/?otp_code={request.user.email_otp_code}",
            }
            message = render_to_string("emails/users/verify_email.txt", context)
            html_message = get_template("emails/users/verify_email.html").render(
                context,
            )

            with suppress(smtplib.SMTPException):
                send_mail(
                    subject=_("Email verify Portal de Repasse."),
                    recipient_list=[request.user.email],
                    fail_silently=False,
                    message=message,
                    from_email=None,
                    html_message=html_message,
                )

        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(
        ["post"],
        detail=False,
        name="Verify email confirm",
        description="Verify user email confirmation with random key",
    )
    def verify_email_confirm(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validate_email_already_verified(request.user)

        # Check if the code is valid and not expired
        if request.user.email_otp_code == serializer.validated_data.get(
            "otp_code",
        ) and timezone.now() - request.user.email_otp_code_sent_at < timezone.timedelta(
            seconds=settings.PR_OTP_CODE_EXPIRATION_TIME,
        ):
            request.user.verified_email = True
            request.user.verified_email_at = timezone.now()
            request.user.save()

            return Response(status=status.HTTP_200_OK)
        raise ValidationError({"detail": _("OTP code not valid or expired")})


class RegistrationInviteViewSet(
    CreateModelMixin,
    ListModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    GenericViewSet,
):
    queryset = RegistrationInvite.objects.all()
    lookup_field = "key"
    serializer_class = RegistrationInviteSerializer

    def get_serializer_class(self):
        if self.action == "retrieve":
            return RetrieveRegistrationInviteSerializer
        if self.action == "list":
            return ListRegistrationInviteSerializer
        if self.action in ["update", "partial_update"]:
            return UpdateRegistrationInviteSerializer
        if self.action == "notify_by_email":
            return RegistrationInviteNotifyByWhatsappSerializer
        return RegistrationInviteSerializer

    def get_permissions(self):
        if self.action == "retrieve":
            permission_classes = [permissions.AllowAny]
        else:
            permission_classes = [IsSellerUser]
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        return RegistrationInvite.objects.order_by("-created_at")

    def perform_create(self, serializer):
        validate_existing_plan_pricing(
            plan=serializer.validated_data["plan"],
            interval=serializer.validated_data["billing_interval"],
        )
        validate_non_existing_user(
            email=serializer.validated_data.get("email"),
            phone=serializer.validated_data.get("phone"),
            cpf=serializer.validated_data.get("cpf"),
        )
        validate_non_existing_company_invite(
            email=serializer.validated_data.get("email"),
            phone=serializer.validated_data.get("phone"),
            cpf=serializer.validated_data.get("cpf"),
        )

        serializer.save(creator=self.request.user)

    @action(detail=True, methods=["post"])
    def notify_by_email(self, request, *args, **kwargs):
        invite = self.get_object()
        if invite.expires_at < timezone.now():
            raise ValidationError({"detail": _("Invite expired")})

        if is_email_communication_active("registration-invite", is_mandatory=True):
            context = {
                "frontend_url": f"{invite.frontend_url}&chave-email={invite.email_key}",
            }
            message = render_to_string("emails/users/registration_invite.txt", context)
            html_message = get_template("emails/users/registration_invite.html").render(
                context,
            )

            with suppress(smtplib.SMTPException):
                send_mail(
                    subject=_("Registration invite"),
                    recipient_list=[invite.email],
                    fail_silently=False,
                    message=message,
                    from_email=None,
                    html_message=html_message,
                )

        return Response(status=status.HTTP_204_NO_CONTENT)


class GroupViewSet(
    CreateModelMixin,
    ListModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    queryset = Group.objects.all()
    permission_classes = [IsCompanyAdmin]
    serializer_class = GroupSerializer

    def get_serializer_class(self):
        if self.action == "list":
            return GroupListSerializer
        if self.action == "create":
            return GroupCreateSerializer
        if self.action in ["update", "partial_update"]:
            return GroupUpdateSerializer
        return GroupSerializer

    def get_queryset(self):
        return Group.objects.filter(
            company=self.request.user.membership.company,
        )

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            permission_classes = [permissions.IsAuthenticated]
        else:
            permission_classes = [IsCompanyAdminOrHasDjangoPermission]
        return [permission() for permission in permission_classes]

    def perform_create(self, serializer):
        validate_non_existing_company_group(
            company=self.request.user.membership.company,
            group_name=serializer.validated_data["name"],
        )

        if not self.request.user.is_staff:
            validate_non_staff_permissions(
                serializer.validated_data["permissions"],
            )
        serializer.save(
            company=self.request.user.membership.company,
            creator=self.request.user,
        )

    def perform_update(self, serializer):
        if not self.request.user.is_staff:
            validate_non_staff_permissions(
                serializer.validated_data["permissions"],
            )
        serializer.save()

    def perform_destroy(self, instance):
        group_in_use = instance.users.exists()
        if group_in_use:
            raise ValidationError(_("There are users linked to this access profile."))
        instance.delete()


class PermissionModuleAPIView(ListAPIView):
    queryset = PermissionModule.objects.all()
    serializer_class = PermissionModuleSerializer
    permission_classes = [AllowAny]
