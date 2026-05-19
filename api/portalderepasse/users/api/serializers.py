from dateutil.relativedelta import relativedelta
from django.contrib.auth.password_validation import validate_password
from django.contrib.contenttypes.models import ContentType
from django.core import exceptions
from django.db import transaction
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from django_cpf_cnpj.validators import validate_cnpj
from djoser.conf import settings as djoser_settings
from djoser.serializers import SetPasswordRetypeSerializer
from djoser.serializers import UsernameSerializer
from rest_framework import serializers
from rest_framework.settings import api_settings

from portalderepasse.companies.api.serializers import MembershipSerializer
from portalderepasse.companies.api.serializers import SimpleCompanySerializer
from portalderepasse.companies.api.serializers import SimpleMembershipSerializer
from portalderepasse.companies.models import Company
from portalderepasse.companies.models import CompanyModuleCounter
from portalderepasse.companies.models import Membership
from portalderepasse.plans.api.serializers import PlanSerializer
from portalderepasse.plans.models import Subscription
from portalderepasse.plans.utils import interval_to_months
from portalderepasse.users.models import Group
from portalderepasse.users.models import Permission
from portalderepasse.users.models import PermissionModule
from portalderepasse.users.models import RegistrationInvite
from portalderepasse.users.models import User
from portalderepasse.users.validators import ensure_group_permission_consistency
from portalderepasse.users.validators import ensure_user_permission_consistency
from portalderepasse.workflow.utils.workflow_template_sync import (
    sync_workflow_templates,
)


class ContentTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContentType
        fields = [
            "id",
            "app_label",
            "model",
            "name",
        ]


class PermissionSerializer(serializers.ModelSerializer):
    content_type = ContentTypeSerializer(read_only=True)

    class Meta:
        model = Permission
        fields = [
            "id",
            "name",
            "codename",
            "content_type",
        ]


class PermissionModuleSerializer(serializers.ModelSerializer):
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = PermissionModule
        fields = [
            "id",
            "code",
            "name",
            "permissions",
        ]

    def get_permissions(self, obj: PermissionModule):
        return PermissionSerializer(
            obj.permissions.filter(is_staff_permission=False),
            many=True,
        ).data


class SimpleUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "cpf",
            "avatar",
        ]


class GroupListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Group
        fields = [
            "id",
            "name",
            "users_count",
            "creator",
            "created_at",
            "updated_at",
        ]


class GroupSerializer(serializers.ModelSerializer):
    permissions = PermissionSerializer(many=True)
    users = SimpleUserSerializer(read_only=True, many=True)
    creator = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Group
        fields = [
            "id",
            "name",
            "permissions",
            "users",
            "creator",
            "created_at",
            "updated_at",
        ]


class SimpleGroupSerializer(serializers.ModelSerializer):
    permissions = PermissionSerializer(many=True)
    creator = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Group
        fields = [
            "id",
            "name",
            "permissions",
            "creator",
            "created_at",
            "updated_at",
        ]


class GroupCreateSerializer(serializers.ModelSerializer):
    users = SimpleUserSerializer(read_only=True, many=True)
    creator = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Group
        fields = [
            "id",
            "name",
            "permissions",
            "users",
            "creator",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        ensure_group_permission_consistency(attrs)
        return attrs


class GroupUpdateSerializer(serializers.ModelSerializer):
    users = SimpleUserSerializer(read_only=True, many=True)
    creator = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Group
        fields = [
            "id",
            "name",
            "permissions",
            "users",
            "creator",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        ensure_group_permission_consistency(attrs)
        return attrs


class CurrentUserSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(read_only=True)
    cpf = serializers.CharField(read_only=True)
    is_active = serializers.BooleanField(read_only=True)
    is_seller = serializers.BooleanField(read_only=True)
    is_staff = serializers.BooleanField(read_only=True)
    is_superuser = serializers.BooleanField(read_only=True)
    verified_email = serializers.BooleanField(read_only=True)
    verified_email_at = serializers.DateTimeField(read_only=True)
    verified_phone = serializers.BooleanField(read_only=True)
    verified_phone_at = serializers.DateTimeField(read_only=True)
    date_joined = serializers.DateTimeField(read_only=True)
    membership = MembershipSerializer(read_only=True)
    groups = SimpleGroupSerializer(read_only=True, many=True)
    user_permissions = PermissionSerializer(read_only=True, many=True)

    class Meta:
        model = User
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "cpf",
            "avatar",
            "is_active",
            "is_seller",
            "is_staff",
            "is_superuser",
            "verified_email",
            "verified_email_at",
            "verified_phone",
            "verified_phone_at",
            "date_joined",
            "language_preference",
            "membership",
            "groups",
            "user_permissions",
        ]

    def validate_phone(self, validated_data):
        return None if validated_data == "" else validated_data

    def validate_cpf(self, validated_data):
        return None if validated_data == "" else validated_data


class VerySimpleUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "name",
            "avatar",
        ]


class UserSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(read_only=True)
    date_joined = serializers.DateTimeField(read_only=True)
    verified_email = serializers.BooleanField(read_only=True)
    verified_email_at = serializers.DateTimeField(read_only=True)
    verified_phone = serializers.BooleanField(read_only=True)
    verified_phone_at = serializers.DateTimeField(read_only=True)
    is_active = serializers.BooleanField(read_only=True)
    language_preference = serializers.CharField(read_only=True)
    membership = SimpleMembershipSerializer()

    class Meta:
        model = User
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "cpf",
            "avatar",
            "is_active",
            "verified_email",
            "verified_email_at",
            "verified_phone",
            "verified_phone_at",
            "date_joined",
            "language_preference",
            "membership",
            "groups",
            "user_permissions",
        ]

    def update(self, instance, validated_data):
        membership_data = validated_data.pop("membership", {})
        groups = validated_data.pop("groups", instance.groups.all())
        user_permissions = validated_data.pop(
            "user_permissions",
            instance.user_permissions.all(),
        )

        for attr, value in membership_data.items():
            setattr(instance.membership, attr, value)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.groups.set(groups)
        instance.user_permissions.set(user_permissions)

        instance.membership.save()
        instance.save()
        return instance

    def validate(self, attrs):
        ensure_user_permission_consistency(attrs)
        return attrs

    def validate_phone(self, validated_data):
        return None if validated_data == "" else validated_data

    def validate_cpf(self, validated_data):
        return None if validated_data == "" else validated_data


class UserRetrieveSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(read_only=True)
    date_joined = serializers.DateTimeField(read_only=True)
    verified_email = serializers.BooleanField(read_only=True)
    verified_email_at = serializers.DateTimeField(read_only=True)
    verified_phone = serializers.BooleanField(read_only=True)
    verified_phone_at = serializers.DateTimeField(read_only=True)
    is_active = serializers.BooleanField(read_only=True)
    language_preference = serializers.CharField(read_only=True)
    membership = SimpleMembershipSerializer()
    groups = SimpleGroupSerializer(read_only=True, many=True)
    user_permissions = PermissionSerializer(read_only=True, many=True)

    class Meta:
        model = User
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "cpf",
            "avatar",
            "is_active",
            "verified_email",
            "verified_email_at",
            "verified_phone",
            "verified_phone_at",
            "date_joined",
            "language_preference",
            "membership",
            "groups",
            "user_permissions",
        ]


class UserDeleteSerializer(serializers.Serializer):
    pass


class UserVerifyEmailSerializer(serializers.Serializer):
    pass


class UserVerifyEmailConfirmSerializer(serializers.Serializer):
    otp_code = serializers.CharField(required=True)


class UserSetPasswordRetypeSerializer(SetPasswordRetypeSerializer):
    default_error_messages = {
        "invalid_password": _("The informed current password is invalid."),
    }


class UserCreatePasswordRetypeSerializer(serializers.ModelSerializer):
    registration_invite = serializers.UUIDField(required=True)
    password = serializers.CharField(style={"input_type": "password"}, write_only=True)
    re_password = serializers.CharField(style={"input_type": "password"})
    company_cnpj = serializers.CharField(
        validators=[validate_cnpj],
        required=False,
        allow_blank=True,
        allow_null=True,
    )
    company_full_name = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
    )
    company_display_name = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
    )
    company_state_registration = serializers.CharField(
        required=False,
        allow_blank=True,
        allow_null=True,
    )
    is_seller = serializers.BooleanField(read_only=True)
    initial_analysis_number = serializers.IntegerField(required=False)
    initial_contract_number = serializers.IntegerField(required=False)

    default_error_messages = {
        "cannot_create_user": (
            djoser_settings.CONSTANTS.messages.CANNOT_CREATE_USER_ERROR
        ),
        "password_mismatch": djoser_settings.CONSTANTS.messages.PASSWORD_MISMATCH_ERROR,
    }

    class Meta:
        model = User
        fields = (
            *tuple(User.REQUIRED_FIELDS),
            djoser_settings.LOGIN_FIELD,
            djoser_settings.USER_ID_FIELD,
            "password",
            "re_password",
            "company_cnpj",
            "company_full_name",
            "company_display_name",
            "company_state_registration",
            "registration_invite",
            "initial_analysis_number",
            "initial_contract_number",
        )

    def _validate_registration_invite(self, registration_invite_uuid, attrs):
        try:
            registration_invite = RegistrationInvite.objects.get(
                key=registration_invite_uuid,
                date_joined__isnull=True,
                expires_at__gte=timezone.now(),
            )
        except RegistrationInvite.DoesNotExist as e:
            raise serializers.ValidationError(
                {"registration_invite": _("Invalid or expired registration invite.")},
            ) from e

        if registration_invite.name and registration_invite.name != attrs.get(
            "name",
            registration_invite.name,
        ):
            raise serializers.ValidationError(
                {
                    "registration_invite": _(
                        "Name is different from the registration invite",
                    ),
                },
            )

        if registration_invite.email and registration_invite.email != attrs.get(
            "email",
            registration_invite.email,
        ):
            raise serializers.ValidationError(
                {
                    "registration_invite": _(
                        "Email is different from the registration invite",
                    ),
                },
            )

        if registration_invite.phone and registration_invite.phone != attrs.get(
            "phone",
            registration_invite.phone,
        ):
            raise serializers.ValidationError(
                {
                    "registration_invite": _(
                        "Phone is different from the registration invite",
                    ),
                },
            )
        return registration_invite

    def validate(self, attrs):
        self.fields.pop("re_password", None)
        re_password = attrs.pop("re_password")

        registration_invite_uuid = attrs.pop("registration_invite", None)

        registration_invite = self._validate_registration_invite(
            registration_invite_uuid,
            attrs,
        )

        company_data = {
            "company_cnpj": attrs.pop("company_cnpj", None),
            "company_full_name": attrs.pop("company_full_name", None),
            "company_display_name": attrs.pop("company_display_name", None),
            "company_state_registration": attrs.pop("company_state_registration", None),
        }

        if company_data["company_cnpj"]:
            existing_company = Company.objects.filter(
                cnpj=company_data["company_cnpj"],
            ).exists()
            if existing_company:
                raise serializers.ValidationError(
                    {"company_cnpj": _("A company with this CNPJ already exists.")},
                )

            if not company_data["company_full_name"]:
                raise serializers.ValidationError(
                    {"company_full_name": _("You must specify a company full name.")},
                )

        company_counter_data = {
            "initial_analysis_number": attrs.pop("initial_analysis_number", 1),
            "initial_contract_number": attrs.pop("initial_contract_number", 1),
        }

        if company_counter_data.get("initial_analysis_number", 0) < 0:
            raise serializers.ValidationError(
                {
                    "initial_analysis_number": _(
                        "Initial analysis number need to be a positive number.",
                    ),
                },
            )
        if company_counter_data.get("initial_contract_number", 0) < 0:
            raise serializers.ValidationError(
                {
                    "initial_contract_number": _(
                        "Initial contract number need to be a positive number.",
                    ),
                },
            )

        user = User(**attrs)
        password = attrs.get("password")

        if attrs["password"] != re_password:
            self.fail("password_mismatch")

        try:
            validate_password(password, user)
        except exceptions.ValidationError as e:
            serializer_error = serializers.as_serializer_error(e)
            raise serializers.ValidationError(
                {"password": serializer_error[api_settings.NON_FIELD_ERRORS_KEY]},
            ) from e

        if "phone" in attrs and not attrs.get("phone", ""):
            attrs.pop("phone")

        attrs.update(company_data)
        attrs.update(company_counter_data)
        attrs.update({"registration_invite": registration_invite})
        return attrs

    def create(self, validated_data):
        registration_invite = validated_data.pop("registration_invite")

        validated_data["name"] = validated_data.get("name", registration_invite.name)
        validated_data["email"] = validated_data.get("email", registration_invite.email)
        validated_data["phone"] = validated_data.get("phone", registration_invite.phone)

        company_data = {
            "cnpj": validated_data.pop("company_cnpj", None),
            "full_name": validated_data.pop("company_full_name", None)
            or validated_data["name"],
            "display_name": validated_data.pop("company_display_name", None),
            "state_registration": validated_data.pop(
                "company_state_registration",
                None,
            ),
        }

        company_counter_data = {
            "initial_analysis_number": validated_data.pop("initial_analysis_number", 1),
            "initial_contract_number": validated_data.pop("initial_contract_number", 1),
        }

        with transaction.atomic():
            # Create User
            user = User.objects.create_user(**validated_data)

            # Create Company
            company = Company.objects.create(
                **company_data,
                creator=user,
                cpf=user.cpf,
            )

            # Create Workflow
            sync_workflow_templates(company.id)

            # Create Membership
            Membership.objects.create(user=user, company=company, is_admin=True)

            # Update Registration Invite
            registration_invite.user = user
            registration_invite.phone = user.phone
            registration_invite.date_joined = user.date_joined
            registration_invite.avatar = user.avatar
            registration_invite.company = company
            registration_invite.save()

            # Create Subscription
            plan_pricing = registration_invite.plan.pricings.get(
                billing_interval=registration_invite.billing_interval,
            )

            next_renewal_at = timezone.now() + relativedelta(
                months=interval_to_months[registration_invite.billing_interval],
            )
            Subscription.objects.create(
                company=company,
                plan_pricing=plan_pricing,
                total_amount_micros=registration_invite.total_amount_micros
                or plan_pricing.total_amount_micros,
                total_discount_micros=registration_invite.total_discount_micros or 0,
                unit_installment_micros=registration_invite.unit_installment_micros,
                installments_count=registration_invite.installments_count,
                valid_until=registration_invite.valid_until,
                next_renewal_at=next_renewal_at,
                is_customer_portal_available=registration_invite.plan.is_customer_portal_available,
                is_analyze_module_available=registration_invite.plan.is_analyze_module_available,
                is_contract_module_available=registration_invite.plan.is_contract_module_available,
                is_user_quota_limited=registration_invite.plan.is_user_quota_limited,
                user_quota_count=registration_invite.plan.user_quota_count,
                is_contract_quota_limited=registration_invite.plan.is_contract_quota_limited,
                contract_quota_count=registration_invite.plan.contract_quota_count,
                is_storage_usage_quota_limited=registration_invite.plan.is_storage_usage_quota_limited,
                storage_usage_quota_megabytes=registration_invite.plan.storage_usage_quota_megabytes,
                is_email_sending_quota_limited=registration_invite.plan.is_email_sending_quota_limited,
                email_sending_quota_count=registration_invite.plan.email_sending_quota_count,
                is_whatsapp_sending_quota_limited=registration_invite.plan.is_whatsapp_sending_quota_limited,
                whatsapp_sending_quota_count=registration_invite.plan.whatsapp_sending_quota_count,
                creator=user,
            )

            # Create Company Module Counters
            if company_counter_data.get("initial_analysis_number"):
                CompanyModuleCounter.objects.create(
                    company=company,
                    module=CompanyModuleCounter.ANALYSIS,
                    initial_number=company_counter_data.get("initial_analysis_number"),
                )
            if company_counter_data.get("initial_contract_number"):
                CompanyModuleCounter.objects.create(
                    company=company,
                    module=CompanyModuleCounter.CONTRACT,
                    initial_number=company_counter_data.get("initial_contract_number"),
                )

        return user


class SetEmailSerializer(UsernameSerializer):
    pass


class RegistrationInviteSerializer(serializers.ModelSerializer):
    date_joined = serializers.DateField(read_only=True)
    creator = serializers.PrimaryKeyRelatedField(many=False, read_only=True)
    company = serializers.PrimaryKeyRelatedField(many=False, read_only=True)

    class Meta:
        model = RegistrationInvite
        fields = [
            "id",
            "key",
            "name",
            "email",
            "phone",
            "date_joined",
            "plan",
            "billing_interval",
            "valid_until",
            "total_amount_micros",
            "total_discount_micros",
            "unit_installment_micros",
            "installments_count",
            "creator",
            "company",
            "expires_at",
            "created_at",
            "updated_at",
        ]

    def validate_phone(self, validated_data):
        return None if validated_data == "" else validated_data

    def validate_cpf(self, validated_data):
        return None if validated_data == "" else validated_data


class ListRegistrationInviteSerializer(serializers.ModelSerializer):
    date_joined = serializers.DateField(read_only=True)
    creator = serializers.PrimaryKeyRelatedField(many=False, read_only=True)
    company = SimpleCompanySerializer(read_only=True)
    expires_at = serializers.DateTimeField(read_only=True)
    plan = PlanSerializer(many=False, read_only=True)

    class Meta:
        model = RegistrationInvite
        fields = [
            "id",
            "key",
            "name",
            "email",
            "phone",
            "user",
            "date_joined",
            "plan",
            "billing_interval",
            "valid_until",
            "total_amount_micros",
            "unit_installment_micros",
            "installments_count",
            "creator",
            "company",
            "expires_at",
            "created_at",
            "updated_at",
            "frontend_url",
        ]


class RetrieveRegistrationInviteSerializer(serializers.ModelSerializer):
    date_joined = serializers.DateField(read_only=True)
    creator = serializers.PrimaryKeyRelatedField(many=False, read_only=True)
    company = serializers.PrimaryKeyRelatedField(many=False, read_only=True)
    expires_at = serializers.DateTimeField(read_only=True)
    plan = PlanSerializer(many=False, read_only=True)

    class Meta:
        model = RegistrationInvite
        fields = [
            "id",
            "key",
            "name",
            "email",
            "phone",
            "date_joined",
            "plan",
            "billing_interval",
            "valid_until",
            "total_amount_micros",
            "total_discount_micros",
            "unit_installment_micros",
            "installments_count",
            "creator",
            "company",
            "expires_at",
            "created_at",
            "updated_at",
            "frontend_url",
        ]


class UpdateRegistrationInviteSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(many=False, read_only=True)

    class Meta:
        model = RegistrationInvite
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "plan",
            "billing_interval",
            "valid_until",
            "total_amount_micros",
            "unit_installment_micros",
            "installments_count",
            "creator",
            "expires_at",
            "created_at",
            "updated_at",
        ]

    def validate_phone(self, validated_data):
        return None if validated_data == "" else validated_data

    def validate_cpf(self, validated_data):
        return None if validated_data == "" else validated_data


class RegistrationInviteNotifyByWhatsappSerializer(serializers.Serializer):
    pass
