from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Max
from django.db.models import OuterRef
from django.db.models import Subquery
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from portalderepasse.customers.models import Customer
from portalderepasse.customers.models import CustomerDynamicFieldValue
from portalderepasse.documents.api.serializers import DocumentSerializer
from portalderepasse.dynamic_fields.formatters import format_only_numbers
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.dynamic_fields.validators import DynamicFieldValueValidator

User = get_user_model()


class DynamicFieldSerializer(serializers.ModelSerializer):
    class Meta:
        model = DynamicField
        fields = [
            "id",
            "name",
            "description",
            "type",
            "module",
            "is_required",
            "position",
            "default_value",
            "select_options",
        ]


class CustomerDynamicFieldValueSerializer(serializers.ModelSerializer):
    field = DynamicFieldSerializer(read_only=True)

    class Meta:
        model = CustomerDynamicFieldValue
        fields = ["id", "field", "value"]


class CustomerSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    dynamic_values = CustomerDynamicFieldValueSerializer(many=True, required=False)

    class Meta:
        model = Customer
        fields = [
            "id",
            "dynamic_values",
            "creator",
            "created_at",
            "updated_at",
        ]


class CustomerRetrieveSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    dynamic_values = CustomerDynamicFieldValueSerializer(many=True, required=False)
    documents = serializers.SerializerMethodField()
    analysis_count = serializers.IntegerField(read_only=True)
    contract_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Customer
        fields = [
            "id",
            "dynamic_values",
            "documents",
            "analysis_count",
            "contract_count",
            "creator",
            "created_at",
            "updated_at",
        ]

    def get_documents(self, obj):
        latest_records = obj.documents.filter(
            dynamic_field=OuterRef("dynamic_field"),
        ).order_by("-created_at")

        queryset = obj.documents.annotate(
            latest_created=Max("created_at"),
        ).filter(
            created_at=Subquery(latest_records.values("created_at")[:1]),
        )

        return DocumentSerializer(
            queryset,
            many=True,
            read_only=True,
        ).data


class CustomerDynamicFieldValueUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerDynamicFieldValue
        fields = ["field", "value"]


class CustomerUpdateSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    dynamic_values = CustomerDynamicFieldValueUpdateSerializer(
        many=True,
        required=False,
    )

    class Meta:
        model = Customer
        fields = [
            "id",
            "dynamic_values",
            "creator",
            "created_at",
            "updated_at",
        ]

    def update(self, instance, validated_data):
        dynamic_values_data = validated_data.pop("dynamic_values", [])
        instance = super().update(instance, validated_data)

        validator = DynamicFieldValueValidator()
        new_dynamic_values = set()
        for data in dynamic_values_data:
            validator.validate(**data)
            field = data.get("field")
            if instance.dynamic_values.filter(field=field).exists():
                value = instance.dynamic_values.get(field=field)
                value.field = data.get("field", value.field)
                value.value = data.get("value", value.value)
                value.save()
                new_dynamic_values.add(value)
            else:
                value = CustomerDynamicFieldValue.objects.create(
                    customer=instance,
                    creator=validated_data.get("creator"),
                    field=data.get("field"),
                    value=data.get("value"),
                )
                new_dynamic_values.add(value)

        instance.dynamic_values.exclude(
            id__in=[value.id for value in new_dynamic_values],
        ).delete()
        return instance


class CustomerDynamicFieldValueCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerDynamicFieldValue
        fields = ["id", "field", "value"]


class CustomerCreateSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    dynamic_values = CustomerDynamicFieldValueCreateSerializer(many=True, required=True)

    class Meta:
        model = Customer
        fields = [
            "id",
            "dynamic_values",
            "creator",
            "created_at",
            "updated_at",
        ]

    def create(self, validated_data):
        dynamic_values_data = validated_data.get("dynamic_values", [])
        creator = self.context[
            "request"
        ].user  # Assuming creator is the authenticated user

        # Validate dynamic values using the validator
        validator = DynamicFieldValueValidator()
        for value_data in dynamic_values_data:
            try:
                validator.validate(**value_data)
                field = value_data.get("field")
                value = value_data.get("value")

                # Validate uniqueness of CPF or CNPJ across customers
                if field.name in ["CPF", "CNPJ"] and value:
                    normalized_value = format_only_numbers(value)

                    # Check for other customers with the same value for this field
                    conflicting_values = CustomerDynamicFieldValue.objects.filter(
                        field__name=field.name,
                        field__company=field.company,
                        value=normalized_value,
                    )

                    if conflicting_values.exists():
                        err_msg = _(
                            "A customer with {field_name} '{value}' already exists.",
                        ).format(field_name=field.name, value=value)
                        raise ValidationError(err_msg)

            except ValidationError as e:
                raise serializers.ValidationError({"dynamic_values": e.message})

        # Use atomic transaction to ensure rollback on failure
        try:
            with transaction.atomic():
                # Create the customer
                customer = Customer.objects.create(
                    company=validated_data["company"],
                    creator=validated_data["creator"],
                )

                # Create dynamic field values
                for value_data in dynamic_values_data:
                    try:
                        CustomerDynamicFieldValue.objects.create(
                            customer=customer,
                            creator=creator,
                            field=value_data["field"],
                            value=value_data["value"],
                        )
                    except ValidationError as e:
                        # Catch model-level validation errors
                        raise ValidationError({"dynamic_values": str(e)})

                return customer
        except ValidationError:
            # Re-raise ValidationError for proper handling by DRF
            raise
        except Exception:
            # Catch any other unexpected errors and return a generic error message
            raise serializers.ValidationError(
                {
                    "non_field_errors": _(
                        "An error occurred while creating the customer.",
                    ),
                },
            )


class CustomerListSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    dynamic_values = serializers.SerializerMethodField()
    analysis_count = serializers.IntegerField(read_only=True)
    contract_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Customer
        fields = [
            "id",
            "dynamic_values",
            "analysis_count",
            "contract_count",
            "creator",
            "created_at",
            "updated_at",
        ]

    def get_dynamic_values(self, obj):
        fields = obj.dynamic_values.filter(field__is_list_display=True)
        return [CustomerDynamicFieldValueSerializer(field).data for field in fields]
