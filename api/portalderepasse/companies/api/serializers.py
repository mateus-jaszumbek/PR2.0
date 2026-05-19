from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.contenttypes.models import ContentType
from django.core import exceptions
from django.db import transaction
from django.utils.translation import gettext_lazy as _
from django_cpf_cnpj.validators import validate_cpf
from djoser.conf import settings as djoser_settings
from rest_framework import serializers
from rest_framework.settings import api_settings

from portalderepasse.analysis.models import AnalysisPartnership
from portalderepasse.companies.models import Company
from portalderepasse.companies.models import CompanyInvite
from portalderepasse.companies.models import CompanyPartner
from portalderepasse.companies.models import CompanyPartnerContact
from portalderepasse.companies.models import Membership
from portalderepasse.companies.validators import (
    ensure_company_invite_permission_consistency,
)
from portalderepasse.plans.api.serializers import SubscriptionSerializer
from portalderepasse.users.models import Group
from portalderepasse.users.models import Permission
from portalderepasse.workflow.models import WorkflowStage

User = get_user_model()


class CompanySerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    subscriptions = SubscriptionSerializer(many=True, read_only=True)
    last_analysis_stage = serializers.PrimaryKeyRelatedField(
        queryset=WorkflowStage.objects.all(),
        allow_null=True,
    )
    last_contracts_stage = serializers.PrimaryKeyRelatedField(
        queryset=WorkflowStage.objects.all(),
        allow_null=True,
    )

    class Meta:
        model = Company
        fields = [
            "id",
            "display_name",
            "full_name",
            "cnpj",
            "cpf",
            "email",
            "phone",
            "alternative_phone",
            "website_url",
            "logo",
            "subscriptions",
            "state_registration",
            "zipcode",
            "number",
            "street",
            "neighbourhood",
            "city",
            "state",
            "country",
            "complement",
            "storage_usage_megabytes",
            "active_members_count",
            "contract_created_in_current_month_count",
            "email_sent_in_current_month_count",
            "whatsapp_sent_in_current_month_count",
            "last_analysis_stage",
            "last_contracts_stage",
            "creator",
            "created_at",
            "updated_at",
        ]


class CompanyRetrieveSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    last_analysis_stage = serializers.PrimaryKeyRelatedField(
        queryset=WorkflowStage.objects.all(),
        allow_null=True,
    )
    last_contracts_stage = serializers.PrimaryKeyRelatedField(
        queryset=WorkflowStage.objects.all(),
        allow_null=True,
    )

    class Meta:
        model = Company
        fields = [
            "id",
            "display_name",
            "full_name",
            "cnpj",
            "cpf",
            "email",
            "phone",
            "alternative_phone",
            "website_url",
            "logo",
            "state_registration",
            "zipcode",
            "number",
            "street",
            "neighbourhood",
            "city",
            "state",
            "country",
            "complement",
            "storage_usage_megabytes",
            "active_members_count",
            "contract_created_in_current_month_count",
            "email_sent_in_current_month_count",
            "whatsapp_sent_in_current_month_count",
            "last_analysis_stage",
            "last_contracts_stage",
            "creator",
            "created_at",
            "updated_at",
        ]


class SimpleCompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = [
            "id",
            "display_name",
            "full_name",
            "cnpj",
            "cpf",
            "email",
            "phone",
            "logo",
        ]


class MembershipSerializer(serializers.ModelSerializer):
    company = CompanySerializer()

    class Meta:
        model = Membership
        fields = [
            "id",
            "user",
            "company",
            "own_data_only",
            "is_admin",
            "is_active",
            "created_at",
            "updated_at",
        ]


class SimpleMembershipSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    company = serializers.PrimaryKeyRelatedField(read_only=True)
    is_active = serializers.BooleanField(read_only=True)

    class Meta:
        model = Membership
        fields = [
            "id",
            "user",
            "company",
            "is_admin",
            "own_data_only",
            "is_active",
            "created_at",
            "updated_at",
        ]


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


class CompanyInviteSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    company = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = CompanyInvite
        fields = [
            "id",
            "key",
            "name",
            "email",
            "phone",
            "is_admin",
            "own_data_only",
            "groups",
            "user_permissions",
            "cpf",
            "creator",
            "company",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        ensure_company_invite_permission_consistency(attrs)
        return attrs

    def validate_phone(self, value):
        return None if value == "" else value

    def validate_cpf(self, value):
        return None if value == "" else value


class CompanyInviteRetrieveSerializer(serializers.ModelSerializer):
    groups = SimpleGroupSerializer(many=True)
    user_permissions = PermissionSerializer(many=True)

    class Meta:
        model = CompanyInvite
        fields = [
            "id",
            "key",
            "name",
            "email",
            "phone",
            "is_admin",
            "own_data_only",
            "groups",
            "user_permissions",
            "cpf",
            "creator",
            "company",
            "created_at",
            "updated_at",
        ]


class CompleteCompanyInviteSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    company = serializers.PrimaryKeyRelatedField(read_only=True)
    password = serializers.CharField(style={"input_type": "password"}, write_only=True)
    re_password = serializers.CharField(style={"input_type": "password"})
    cpf = serializers.CharField(
        required=True,
        allow_null=False,
        allow_blank=False,
        validators=[validate_cpf],
    )
    email = serializers.CharField(required=True, allow_null=False, allow_blank=False)

    default_error_messages = {
        "cannot_create_user": (
            djoser_settings.CONSTANTS.messages.CANNOT_CREATE_USER_ERROR
        ),
        "password_mismatch": djoser_settings.CONSTANTS.messages.PASSWORD_MISMATCH_ERROR,
    }

    class Meta:
        model = CompanyInvite
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "password",
            "re_password",
            "cpf",
            "creator",
            "company",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        self.fields.pop("re_password", None)
        re_password = attrs.pop("re_password")
        user = User(**attrs)
        password = attrs.get("password")

        if attrs["password"] != re_password:
            raise serializers.ValidationError(
                {"password": "Passwords do not match"},
            )

        try:
            validate_password(password, user)
        except exceptions.ValidationError as e:
            serializer_error = serializers.as_serializer_error(e)
            raise serializers.ValidationError(
                {"password": serializer_error[api_settings.NON_FIELD_ERRORS_KEY]},
            ) from e

        if "phone" in attrs and not attrs.get("phone", ""):
            attrs.pop("phone")

        return attrs


class CompanyPartnerSerializer(serializers.ModelSerializer):
    """
    Serializer for retrieving, listing, and updating CompanyPartner instances.
    Includes contacts as a writable field with validation for at least one contact.
    """

    company = serializers.SlugRelatedField(
        read_only=True,
        slug_field="full_name",
        help_text=_("The full name of the company associated with the partner."),
    )
    creator = serializers.SlugRelatedField(
        read_only=True,
        slug_field="name",
        help_text=_("The name of the user who created the partnership."),
    )
    contacts = serializers.PrimaryKeyRelatedField(
        queryset=CompanyPartnerContact.objects.all(),
        many=True,
        required=True,
        help_text=_(
            "List of contact IDs for this partnership. "
            "At least one contact must be provided.",
        ),
    )

    class Meta:
        model = CompanyPartner
        fields = [
            "id",
            "company",
            "name",
            "cnpj",
            "cpf",
            "email",
            "phone",
            "alternative_phone",
            "website_url",
            "address",
            "zipcode",
            "city",
            "state",
            "country",
            "partnership_type",
            "is_active",
            "creator",
            "created_at",
            "updated_at",
            "contacts",
        ]
        read_only_fields = [
            "id",
            "company",
            "creator",
            "created_at",
            "updated_at",
        ]

    def validate(self, data):
        """
        Ensure at least one contact is provided.
        """
        contacts = data.get("contacts", [])
        if not contacts:
            raise serializers.ValidationError(
                {
                    "contacts": _("At least one contact must be provided."),
                },
            )
        return data

    def update(self, instance, validated_data):
        """
        Handle updating the CompanyPartner instance, including contacts.
        """
        return super().update(instance, validated_data)


class SimpleCompanyPartnerContactSerializer(serializers.ModelSerializer):
    """
    Serializer for simple CompanyPartnerContact instances.
    """

    creator = serializers.SlugRelatedField(
        read_only=True,
        slug_field="name",
        help_text=_("The name of the user who created this contact."),
    )

    class Meta:
        model = CompanyPartnerContact
        fields = [
            "id",
            "name",
            "email",
            "phone",
            "has_analysis_partnerships",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "creator",
            "created_at",
            "updated_at",
        ]


class CompanyPartnerCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating and updating CompanyPartner
    instances with nested CompanyPartnerContact creation.
    Contacts are provided as a list of objects with name, email, and phone.
    """

    contacts = SimpleCompanyPartnerContactSerializer(
        many=True,
        required=True,
        help_text=_(
            "List of contact objects for this partnership. "
            "At least one contact must be provided.",
        ),
    )

    class Meta:
        model = CompanyPartner
        fields = [
            "id",
            "name",
            "cnpj",
            "cpf",
            "email",
            "phone",
            "alternative_phone",
            "website_url",
            "address",
            "zipcode",
            "city",
            "state",
            "country",
            "partnership_type",
            "is_active",
            "contacts",
        ]

    def validate(self, data):
        """
        Validate that at least one contact is provided,
        the partner name is unique for the company,
        and contact names are unique for the company partner.
        """
        contacts = data.get("contacts", [])
        if not contacts:
            raise serializers.ValidationError(
                {
                    "contacts": _("At least one contact must be provided."),
                },
            )

        # Check for existing partner with the same name and company
        company = self.context["request"].user.membership.company
        name = data.get("name")
        instance = getattr(self, "instance", None)
        if instance:
            if (
                CompanyPartner.objects.filter(company=company, name=name)
                .exclude(id=instance.id)
                .exists()
            ):
                raise serializers.ValidationError(
                    {
                        "name": _(
                            "A partner with this name already exists for this company.",
                        ),
                    },
                )
        elif CompanyPartner.objects.filter(company=company, name=name).exists():
            raise serializers.ValidationError(
                {
                    "name": _(
                        "A partner with this name already exists for this company.",
                    ),
                },
            )

        # Validate uniqueness of email and name in contacts
        emails = set()
        names = set()
        for contact in contacts:
            email = contact.get("email")
            contact_name = contact.get("name")

            # Check for duplicate emails in the input
            if email in emails:
                raise serializers.ValidationError(
                    {
                        "contacts": _(
                            f"Duplicate email found: {email}. "
                            f"Each contact must have a unique email.",
                        ),
                    },
                )
            if email:
                emails.add(email)

            # Check for duplicate names in the input
            if contact_name in names:
                raise serializers.ValidationError(
                    {
                        "contacts": _(
                            f"Duplicate contact name found: {contact_name}. "
                            f"Each contact must have a unique "
                            f"name for the company partner.",
                        ),
                    },
                )
            if contact_name:
                names.add(contact_name)

        # Validate that contacts being removed are not linked to an Analysis
        if self.instance:  # Only for updates
            existing_contacts = {
                contact.name
                for contact in CompanyPartnerContact.objects.filter(
                    company_partner=self.instance,
                )
            }
            new_contacts = {contact["name"] for contact in contacts}
            removed_contacts = existing_contacts - new_contacts
            for contact_name in removed_contacts:
                contact = CompanyPartnerContact.objects.get(
                    company_partner=self.instance,
                    name=contact_name,
                )
                if AnalysisPartnership.objects.filter(
                    responsible_contacts=contact,
                ).exists():
                    raise serializers.ValidationError(
                        {
                            "contacts": _(
                                "Cannot remove contact '{contact_name}' as it is "
                                "linked to one or more Analysis records.",
                            ).format(contact_name=contact_name),
                        },
                    )

        return data

    def create(self, validated_data):
        """
        Create a CompanyPartner instance and
        its associated contacts within a transaction.
        """
        contacts_data = validated_data.pop("contacts")
        with transaction.atomic():
            # Create the CompanyPartner instance
            instance = super().create(validated_data)

            # Create CompanyPartnerContact records for each contact
            for contact_data in contacts_data:
                CompanyPartnerContact.objects.create(
                    company_partner=instance,
                    name=contact_data.get("name"),
                    email=contact_data.get("email"),
                    phone=contact_data.get("phone"),
                    creator=self.context["request"].user,
                )

        return instance

    def update(self, instance, validated_data):
        """
        Update a CompanyPartner instance and its
        associated contacts within a transaction.
        - Updates existing contacts matched by name.
        - Creates new contacts for unmatched names.
        - Prevents deletion of contacts linked to Analysis records
            (validation handled in validate method).
        """
        contacts_data = validated_data.pop("contacts")
        with transaction.atomic():
            # Update the CompanyPartner instance
            instance = super().update(instance, validated_data)

            # Get existing contacts
            existing_contacts = {
                contact.name: contact
                for contact in CompanyPartnerContact.objects.filter(
                    company_partner=instance,
                )
            }

            # Process provided contacts
            for contact_data in contacts_data:
                name = contact_data.get("name")
                if name in existing_contacts:
                    # Update existing contact
                    contact = existing_contacts.pop(name)
                    contact.name = name
                    contact.phone = contact_data.get("phone", contact.phone)
                    contact.email = contact_data.get("email", contact.email)
                    contact.save()
                else:
                    # Create new contact
                    CompanyPartnerContact.objects.create(
                        company_partner=instance,
                        name=name,
                        email=contact_data.get("email"),
                        phone=contact_data.get("phone"),
                        creator=self.context["request"].user,
                    )

            # Delete contacts not included in the input
            # (validation ensures no linked contacts are deleted)
            for contact in existing_contacts.values():
                contact.delete()

        return instance


class CompanyPartnerContactSerializer(serializers.ModelSerializer):
    """
    Serializer for CompanyPartnerContact instances.
    """

    company_partner = serializers.SlugRelatedField(
        queryset=CompanyPartner.objects.all(),
        slug_field="name",
        help_text=_("The name of the company partner associated with this contact."),
    )
    creator = serializers.SlugRelatedField(
        read_only=True,
        slug_field="name",
        help_text=_("The name of the user who created this contact."),
    )

    class Meta:
        model = CompanyPartnerContact
        fields = [
            "id",
            "company_partner",
            "name",
            "email",
            "phone",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "creator",
            "created_at",
            "updated_at",
        ]


class CompanyPartnerContactCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for CompanyPartnerContact instances.
    """

    company_partner = serializers.PrimaryKeyRelatedField(
        queryset=CompanyPartner.objects.all(),
    )
    creator = serializers.SlugRelatedField(
        read_only=True,
        slug_field="name",
        help_text=_("The name of the user who created this contact."),
    )

    class Meta:
        model = CompanyPartnerContact
        fields = [
            "id",
            "company_partner",
            "name",
            "email",
            "phone",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "creator",
            "created_at",
            "updated_at",
        ]
