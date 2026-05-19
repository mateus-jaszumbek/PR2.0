from django.contrib.auth import get_user_model
from rest_framework import serializers

from portalderepasse.analysis.models import Analysis
from portalderepasse.analysis.models import AnalysisApplication
from portalderepasse.analysis.models import AnalysisAttachment
from portalderepasse.analysis.models import AnalysisDynamicFieldValue
from portalderepasse.analysis.models import AnalysisPartnership
from portalderepasse.analysis.models import AnalysisResponsibility
from portalderepasse.companies.models import CompanyPartner
from portalderepasse.companies.models import CompanyPartnerContact
from portalderepasse.contracts.models import Contract
from portalderepasse.documents.api.serializers import DocumentSerializer
from portalderepasse.documents.utils import get_latest_documents_queryset
from portalderepasse.dynamic_fields.api.serializers import (
    RequiredDynamicFieldSerializer,
)
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.dynamic_fields.validators import DynamicFieldValueValidator
from portalderepasse.workflow.api.serializers import SimpleWorkflowGroupSerializer
from portalderepasse.workflow.api.serializers import WorkflowGroupSerializer
from portalderepasse.workflow.api.serializers import WorkflowStageSerializer

User = get_user_model()


class AnalysisDynamicFieldValueSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnalysisDynamicFieldValue
        fields = ["id", "field", "value"]


class AnalysisSerializer(serializers.ModelSerializer):
    creator = serializers.SlugRelatedField(slug_field="name", read_only=True)
    dynamic_values = AnalysisDynamicFieldValueSerializer(many=True)
    documents = serializers.SerializerMethodField()
    customers = serializers.SerializerMethodField()
    responsible_users = serializers.SerializerMethodField()
    company_partners = serializers.SerializerMethodField()
    required_dynamic_fields = RequiredDynamicFieldSerializer(many=True)
    unrequired_dynamic_fields = RequiredDynamicFieldSerializer(many=True)
    current_stage = WorkflowStageSerializer()
    current_group = SimpleWorkflowGroupSerializer()

    class Meta:
        model = Analysis
        read_only_fields = (
            "id",
            "key",
            "creator",
            "required_dynamic_fields",
            "unrequired_dynamic_fields",
            "current_stage",
            "current_group",
        )
        fields = [
            "id",
            "key",
            "number",
            "dynamic_values",
            "documents",
            "creator",
            "customers",
            "responsible_users",
            "company_partners",
            "required_dynamic_fields",
            "unrequired_dynamic_fields",
            "current_group",
            "current_stage",
            "current_progress_percent",
            "current_time_elapsed_days",
            "current_deadline_days",
            "current_deadline_at",
            "current_reason",
            "created_at",
            "updated_at",
        ]

    def get_documents(self, obj):
        documents_qs = get_latest_documents_queryset(obj.documents)
        return DocumentSerializer(documents_qs, many=True, read_only=True).data

    def get_customers(self, obj):
        # Fetch related customers through AnalysisApplication
        applications = obj.applications.select_related("customer").order_by(
            "created_at",
        )
        return [
            {"id": app.customer.id, "name": app.customer.name, "cpf": app.customer.cpf}
            for app in applications
        ]

    def get_responsible_users(self, obj):
        # Fetch related users through AnalysisResponsibility
        users = obj.responsible_users.all()  # Access via ManyToMany field
        return [
            {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "phone": str(user.phone) if user.phone else None,
            }
            for user in users
        ]

    def get_company_partners(self, obj):
        partners = obj.company_partners.all()
        return [
            {
                "id": partner.id,
                "name": partner.name,
                "responsible_contacts": [
                    {
                        "id": contact.id,
                        "name": contact.name,
                        "email": contact.email,
                        "phone": str(contact.phone) if contact.phone else None,
                    }
                    for contact in partner.partner_analysis.get(
                        analysis=obj,
                    ).responsible_contacts.all()
                ],
            }
            for partner in partners
        ]


class AnalysisAttachmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnalysisAttachment
        fields = [
            "id",
            "name",
            "file",
            "analysis",
            "created_at",
            "updated_at",
        ]


class SimpleContractSerializer(serializers.ModelSerializer):
    class Meta:
        model = Contract
        fields = [
            "id",
            "number",
            "created_at",
            "updated_at",
        ]


class AnalysisRetrieveSerializer(serializers.ModelSerializer):
    creator = serializers.SlugRelatedField(slug_field="name", read_only=True)
    dynamic_values = AnalysisDynamicFieldValueSerializer(many=True)
    documents = serializers.SerializerMethodField()
    attachments = AnalysisAttachmentSerializer(many=True)
    contract = SimpleContractSerializer()
    customers = serializers.SerializerMethodField()
    responsible_users = serializers.SerializerMethodField()
    company_partners = serializers.SerializerMethodField()
    required_dynamic_fields = RequiredDynamicFieldSerializer(many=True)
    unrequired_dynamic_fields = RequiredDynamicFieldSerializer(many=True)
    current_stage = WorkflowStageSerializer()
    current_group = WorkflowGroupSerializer()
    was_migrated_by = serializers.SlugRelatedField(slug_field="name", read_only=True)

    class Meta:
        model = Analysis
        read_only_fields = (
            "id",
            "key",
            "creator",
            "required_dynamic_fields",
            "unrequired_dynamic_fields",
            "current_stage",
            "current_group",
        )
        fields = [
            "id",
            "key",
            "number",
            "dynamic_values",
            "documents",
            "attachments",
            "contract",
            "creator",
            "customers",
            "responsible_users",
            "company_partners",
            "required_dynamic_fields",
            "unrequired_dynamic_fields",
            "current_group",
            "current_stage",
            "current_progress_percent",
            "current_time_elapsed_days",
            "current_deadline_days",
            "current_deadline_at",
            "current_reason",
            "was_migrated_at",
            "was_migrated_by",
            "created_at",
            "updated_at",
        ]

    def get_documents(self, obj):
        documents_qs = get_latest_documents_queryset(obj.documents)
        return DocumentSerializer(documents_qs, many=True, read_only=True).data

    def get_customers(self, obj):
        # Use the through relation (applications) to preserve order and optimize queries
        applications = obj.applications.select_related("customer").order_by(
            "created_at",
        )
        return [
            {
                "id": app.customer.id,
                "name": app.customer.name,
                "cpf": app.customer.cpf,
                "documents": DocumentSerializer(
                    get_latest_documents_queryset(app.customer.documents),
                    many=True,
                    read_only=True,
                ).data,
            }
            for app in applications
        ]

    def get_responsible_users(self, obj):
        # Fetch related users through AnalysisResponsibility
        users = obj.responsible_users.all()  # Access via ManyToMany field
        return [
            {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "phone": str(user.phone) if user.phone else None,
            }
            for user in users
        ]

    def get_company_partners(self, obj):
        partners = obj.company_partners.all()
        return [
            {
                "id": partner.id,
                "name": partner.name,
                "responsible_contacts": [
                    {
                        "id": contact.id,
                        "name": contact.name,
                        "email": contact.email,
                        "phone": str(contact.phone) if contact.phone else None,
                    }
                    for contact in partner.partner_analysis.get(
                        analysis=obj,
                    ).responsible_contacts.all()
                ],
            }
            for partner in partners
        ]


class AnalysisResponsibilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = AnalysisResponsibility
        fields = ["id", "analysis", "user", "creator", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at", "creator"]

    def validate(self, data):
        # Ensure the creator is set to the current user when creating
        if self.context["request"].method == "POST":
            data["creator"] = self.context["request"].user
        return data


class AnalysisPartnershipSerializer(serializers.ModelSerializer):
    responsible_contacts = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=CompanyPartnerContact.objects.all(),
        required=False,
        write_only=True,
    )

    class Meta:
        model = AnalysisPartnership
        fields = [
            "id",
            "analysis",
            "company_partner",
            "responsible_contacts",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "creator"]

    def validate(self, data):
        # Ensure the creator is set to the current user when creating
        if self.context["request"].method == "POST":
            data["creator"] = self.context["request"].user

        # Validate that responsible_contacts belong to the company_partner
        company_partner = data.get("company_partner")
        responsible_contacts = data.get("responsible_contacts", [])
        if responsible_contacts and company_partner:
            invalid_contacts = [
                contact.id
                for contact in responsible_contacts
                if contact.company_partner != company_partner
            ]
            if invalid_contacts:
                raise serializers.ValidationError(
                    {
                        "responsible_contacts": f"Contacts with IDs "
                        f"{invalid_contacts} do not belong to "
                        f"the specified company partner.",
                    },
                )

        return data


class AnalysisApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnalysisApplication
        fields = ["id", "analysis", "customer", "creator", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at", "creator"]

    def validate(self, data):
        # Ensure the creator is set to the current user when creating
        if self.context["request"].method == "POST":
            data["creator"] = self.context["request"].user
        return data


class CompanyPartnerInputSerializer(serializers.Serializer):
    company_partner = serializers.PrimaryKeyRelatedField(
        queryset=CompanyPartner.objects.all(),
    )
    responsible_contacts = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=CompanyPartnerContact.objects.all(),
        required=False,
    )

    def validate(self, data):
        # Validate that responsible_contacts belong to the company_partner
        company_partner = data["company_partner"]
        responsible_contacts = data.get("responsible_contacts", [])
        if responsible_contacts:
            invalid_contacts = [
                contact.id
                for contact in responsible_contacts
                if contact.company_partner != company_partner
            ]
            if invalid_contacts:
                raise serializers.ValidationError(
                    {
                        "responsible_contacts": f"Contacts with IDs "
                        f"{invalid_contacts} do not belong to the "
                        f"specified company partner.",
                    },
                )
        return data


class AnalysisCreateSerializer(serializers.ModelSerializer):
    """
    Serializer used *only* for POST /analysis/.
    Accepts plain lists of primary keys for the linked objects.
    """

    dynamic_values = AnalysisDynamicFieldValueSerializer(many=True, required=False)

    # write-only arrays of ids; no leak on the output
    customers = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=AnalysisApplication._meta.get_field(
            "customer",
        ).related_model.objects.all(),
        write_only=True,
    )
    responsible_users = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=User.objects.all(),
        write_only=True,
    )
    company_partners = CompanyPartnerInputSerializer(
        many=True,
        write_only=True,
        required=False,
        allow_null=True,
    )
    required_dynamic_fields = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=DynamicField.objects.none(),  # Placeholder, overridden in get_fields
        write_only=True,
        required=False,
    )
    unrequired_dynamic_fields = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=DynamicField.objects.none(),  # Placeholder, overridden in get_fields
        write_only=True,
        required=False,
    )

    class Meta:
        model = Analysis
        read_only_fields = ("id", "key", "created_at", "updated_at")
        fields = (
            "id",
            "key",
            "dynamic_values",
            "customers",
            "responsible_users",
            "company_partners",
            "required_dynamic_fields",
            "unrequired_dynamic_fields",
            "created_at",
            "updated_at",
        )

    def get_fields(self):
        fields = super().get_fields()
        user = self.context["request"].user
        if (
            user.is_authenticated
            and hasattr(user, "membership")
            and user.membership.company
        ):
            # Filter DynamicField by company, module="customers", and is_required
            fields["required_dynamic_fields"].queryset = DynamicField.objects.filter(
                company=user.membership.company,
                module__in=["customers", "analysis"],
                is_required=False,
            )
            fields["unrequired_dynamic_fields"].queryset = DynamicField.objects.filter(
                company=user.membership.company,
                module__in=["customers", "analysis"],
                is_required=True,
            )
        return fields

    def _validate_requirement_fields(self, value):
        if value:
            user_company = self.context["request"].user.membership.company

            invalid_fields = [
                field.id
                for field in value
                if field.company != user_company
                or field.module not in ["customers", "analysis"]
            ]

            if invalid_fields:
                raise serializers.ValidationError(
                    f"Dynamic fields with IDs {invalid_fields} do not belong to the "
                    f"user's company, module 'customers' or 'analysis'.",
                )
        return value

    def validate_required_dynamic_fields(self, value):
        return self._validate_requirement_fields(value)

    def validate_unrequired_dynamic_fields(self, value):
        return self._validate_requirement_fields(value)

    def create(self, validated_data):
        req_user = self.context["request"].user
        company = req_user.membership.company

        # pop the nested payloads BEFORE calling Analysis.objects.create()
        dynamic_values = validated_data.pop("dynamic_values", [])
        customers = validated_data.pop("customers", [])
        responsible_users = validated_data.pop("responsible_users", [])
        company_partners_data = validated_data.pop("company_partners", [])
        required_dynamic_fields = validated_data.pop("required_dynamic_fields", [])
        unrequired_dynamic_fields = validated_data.pop("unrequired_dynamic_fields", [])

        analysis = Analysis.objects.create(company=company, creator=req_user)

        validator = DynamicFieldValueValidator()
        # dynamic values
        for val in dynamic_values:
            validator.validate(**val)
            AnalysisDynamicFieldValue.objects.create(
                analysis=analysis,
                creator=req_user,
                **val,
            )

        # applications
        AnalysisApplication.objects.bulk_create(
            [
                AnalysisApplication(
                    analysis=analysis,
                    customer=customer,
                    creator=req_user,
                )
                for customer in customers
            ],
        )

        # responsibilities
        AnalysisResponsibility.objects.bulk_create(
            [
                AnalysisResponsibility(analysis=analysis, user=user, creator=req_user)
                for user in responsible_users
            ],
        )

        # Partnerships
        partnerships = []
        for partner_data in company_partners_data:
            partnership = AnalysisPartnership(
                analysis=analysis,
                company_partner=partner_data["company_partner"],
                creator=req_user,
            )
            partnerships.append(partnership)

        # Bulk create partnerships
        AnalysisPartnership.objects.bulk_create(partnerships)

        # Assign responsible contacts to partnerships
        for partnership, partner_data in zip(
            partnerships,
            company_partners_data,
            strict=False,
        ):
            responsible_contacts = partner_data.get("responsible_contacts", [])
            if responsible_contacts:
                partnership.responsible_contacts.set(responsible_contacts)

        # Handle requirement dynamic fields
        if required_dynamic_fields:
            analysis.required_dynamic_fields.set(required_dynamic_fields)

        if unrequired_dynamic_fields:
            analysis.unrequired_dynamic_fields.set(unrequired_dynamic_fields)

        return analysis


class AnalysisUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer used *only* for PATCH/PUT /analysis/<id>/.
    Accepts plain lists of primary keys for the linked objects,
    allowing partial updates.
    """

    dynamic_values = AnalysisDynamicFieldValueSerializer(many=True, required=False)
    customers = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=AnalysisApplication._meta.get_field(
            "customer",
        ).related_model.objects.all(),
        write_only=True,
        required=False,
    )
    responsible_users = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=User.objects.all(),
        write_only=True,
        required=False,
    )
    company_partners = CompanyPartnerInputSerializer(
        many=True,
        write_only=True,
        required=False,
        allow_null=True,
    )
    required_dynamic_fields = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=DynamicField.objects.all(),
        write_only=True,
        required=False,
    )
    unrequired_dynamic_fields = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=DynamicField.objects.all(),
        write_only=True,
        required=False,
    )

    class Meta:
        model = Analysis
        read_only_fields = (
            "id",
            "key",
            "created_at",
            "updated_at",
            "company",
            "creator",
        )
        fields = (
            "id",
            "key",
            "dynamic_values",
            "customers",
            "responsible_users",
            "company_partners",
            "required_dynamic_fields",
            "unrequired_dynamic_fields",
            "created_at",
            "updated_at",
        )

    def get_fields(self):
        """
        Dynamically set the queryset for required_dynamic_fields
        based on the user's company.
        """
        fields = super().get_fields()
        user = self.context["request"].user
        if (
            user.is_authenticated
            and hasattr(user, "membership")
            and user.membership.company
        ):
            fields["required_dynamic_fields"].queryset = DynamicField.objects.filter(
                company=user.membership.company,
                module__in=["customers", "analysis"],
                is_required=False,
            )
            fields["unrequired_dynamic_fields"].queryset = DynamicField.objects.filter(
                company=user.membership.company,
                module__in=["customers", "analysis"],
                is_required=True,
            )
        return fields

    def _validate_requirement_fields(self, value):
        if value:
            user_company = self.context["request"].user.membership.company

            invalid_fields = [
                field.id
                for field in value
                if field.company != user_company
                or field.module not in ["customers", "analysis"]
            ]

            if invalid_fields:
                raise serializers.ValidationError(
                    f"Dynamic fields with IDs {invalid_fields} do not belong to the "
                    f"user's company, module 'customers' or 'analysis'.",
                )
        return value

    def validate_required_dynamic_fields(self, value):
        return self._validate_requirement_fields(value)

    def validate_unrequired_dynamic_fields(self, value):
        return self._validate_requirement_fields(value)

    def update(self, instance, validated_data):
        """Update an Analysis instance and its related objects."""
        req_user = self.context["request"].user

        # Pop nested data
        dynamic_values = validated_data.pop("dynamic_values", None)
        customers = validated_data.pop("customers", None)
        responsible_users = validated_data.pop("responsible_users", None)
        company_partners_data = validated_data.pop("company_partners", None)
        required_dynamic_fields = validated_data.pop("required_dynamic_fields", None)
        unrequired_dynamic_fields = validated_data.pop(
            "unrequired_dynamic_fields",
            None,
        )

        # Update scalar fields on the Analysis instance (if any)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Update dynamic values (replace existing ones)
        if dynamic_values is not None:
            validator = DynamicFieldValueValidator()
            AnalysisDynamicFieldValue.objects.filter(analysis=instance).delete()
            for val in dynamic_values or []:
                validator.validate(**val)
                AnalysisDynamicFieldValue.objects.create(
                    analysis=instance,
                    creator=req_user,
                    **val,
                )

        # Update customers (replace existing applications)
        if customers is not None:
            AnalysisApplication.objects.filter(analysis=instance).delete()
            AnalysisApplication.objects.bulk_create(
                [
                    AnalysisApplication(
                        analysis=instance,
                        customer=customer,
                        creator=req_user,
                    )
                    for customer in customers or []
                ],
            )

        # Update responsible users (replace existing responsibilities)
        if responsible_users is not None:
            AnalysisResponsibility.objects.filter(analysis=instance).delete()
            AnalysisResponsibility.objects.bulk_create(
                [
                    AnalysisResponsibility(
                        analysis=instance,
                        user=user,
                        creator=req_user,
                    )
                    for user in responsible_users or []
                ],
            )

        # Update company partnerships (replace existing partnerships)
        if company_partners_data is not None:
            AnalysisPartnership.objects.filter(analysis=instance).delete()
            partnerships = []
            for partner_data in company_partners_data or []:
                partnership = AnalysisPartnership(
                    analysis=instance,
                    company_partner=partner_data["company_partner"],
                    creator=req_user,
                )
                partnerships.append(partnership)
            AnalysisPartnership.objects.bulk_create(partnerships)
            # Assign responsible contacts to partnerships
            for partnership, partner_data in zip(
                partnerships,
                company_partners_data or [],
                strict=False,
            ):
                responsible_contacts = partner_data.get("responsible_contacts", [])
                if responsible_contacts:
                    partnership.responsible_contacts.set(responsible_contacts)

        # Update required customer dynamic fields (replace existing)
        if required_dynamic_fields is not None:
            instance.required_dynamic_fields.set(required_dynamic_fields or [])

        if unrequired_dynamic_fields is not None:
            instance.unrequired_dynamic_fields.set(unrequired_dynamic_fields or [])

        return instance


class AnalysisMigrateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Analysis
        fields = []


class SimpleAnalysisSerializer(serializers.ModelSerializer):
    was_migrated_by = serializers.SlugRelatedField(read_only=True, slug_field="name")

    class Meta:
        model = Analysis
        fields = [
            "id",
            "number",
            "was_migrated_at",
            "was_migrated_by",
            "created_at",
            "updated_at",
        ]


class AnalysisExportSerializer(serializers.Serializer):
    property_field_names = serializers.ListField(
        child=serializers.CharField(),
        allow_empty=True,
    )
    dynamics_field_names = serializers.ListField(
        child=serializers.CharField(),
        allow_empty=True,
    )

    class Meta:
        fields = [
            "property_field_names",
            "dynamics_field_names",
        ]

    def validate_property_field_names(self, value):
        allowed_fields = {
            "number",
            "name",
            "cpf",
            "created_at",
            "credit_module_expires",
            "group",
            "stage",
            "progress",
            "responsible_users",
            "deadline",
        }
        invalid_fields = [field for field in value if field not in allowed_fields]
        if invalid_fields:
            raise serializers.ValidationError(
                f"Invalid property field names: {invalid_fields}. "
                f"Allowed fields are: {allowed_fields}",
            )
        return value
