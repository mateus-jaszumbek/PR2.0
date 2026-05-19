from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers

from portalderepasse.companies.models import Company
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.dynamic_fields.models import DynamicFieldGroup
from portalderepasse.dynamic_fields.models import DynamicFieldTab

User = get_user_model()


class DynamicFieldSerializer(serializers.ModelSerializer):
    """Serializer for DynamicField model"""

    tab = serializers.PrimaryKeyRelatedField(queryset=DynamicFieldTab.objects.all())
    group = serializers.PrimaryKeyRelatedField(
        queryset=DynamicFieldGroup.objects.all(),
        allow_null=True,
    )
    creator = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())

    class Meta:
        model = DynamicField
        fields = [
            "id",
            "name",
            "description",
            "type",
            "position",
            "select_options",
            "currency",
            "template",
            "max_length",
            "module",
            "is_required",
            "is_list_display",
            "default_value",
            "columns_count",
            "tab",
            "group",
            "editable",
            "is_fixed",
            "is_active",
            "dependencies",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def create(self, validated_data):
        value_data = validated_data.pop("value", None)
        instance = DynamicField.objects.create(**validated_data)
        if value_data:
            instance.value = value_data
            instance.save()
        return instance

    def update(self, instance, validated_data):
        value_data = validated_data.pop("value", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if value_data is not None:
            instance.value = value_data
        instance.save()
        return instance


class CreateDynamicFieldSerializer(serializers.ModelSerializer):
    """Serializer for DynamicField model"""

    tab = serializers.PrimaryKeyRelatedField(queryset=DynamicFieldTab.objects.none())
    group = serializers.PrimaryKeyRelatedField(
        queryset=DynamicFieldGroup.objects.none(),
        allow_null=True,
    )
    creator = serializers.PrimaryKeyRelatedField(read_only=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Dynamically set the queryset for 'tab' based on the request context
        if "request" in self.context:
            company = self.context["request"].user.membership.company
            self.fields["tab"].queryset = DynamicFieldTab.objects.filter(
                company=company,
            )
            self.fields["group"].queryset = DynamicFieldGroup.objects.filter(
                company=company,
            )

    class Meta:
        model = DynamicField
        fields = [
            "id",
            "name",
            "description",
            "type",
            "position",
            "select_options",
            "currency",
            "max_length",
            "module",
            "is_required",
            "is_list_display",
            "default_value",
            "columns_count",
            "tab",
            "group",
            "is_active",
            "dependencies",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


class UpdateDynamicFieldSerializer(serializers.ModelSerializer):
    """Serializer for DynamicField model"""

    tab = serializers.PrimaryKeyRelatedField(queryset=DynamicFieldTab.objects.none())
    group = serializers.PrimaryKeyRelatedField(
        queryset=DynamicFieldGroup.objects.none(),
        allow_null=True,
    )
    creator = serializers.PrimaryKeyRelatedField(read_only=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Dynamically set the queryset for 'tab' based on the request context
        if "request" in self.context:
            company = self.context["request"].user.membership.company
            self.fields["tab"].queryset = DynamicFieldTab.objects.filter(
                company=company,
            )
            self.fields["group"].queryset = DynamicFieldGroup.objects.filter(
                company=company,
            )

    class Meta:
        model = DynamicField
        fields = [
            "id",
            "name",
            "description",
            "select_options",
            "position",
            "max_length",
            "is_required",
            "is_list_display",
            "default_value",
            "columns_count",
            "tab",
            "group",
            "is_active",
            "dependencies",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at", "creator"]


# Custom ListSerializer for bulk operations
class BulkUpdateDynamicFieldListSerializer(serializers.ListSerializer):
    def update(self, instances, validated_data):
        # Map instances by ID for efficient lookup
        instance_mapping = {instance.id: instance for instance in instances}

        # Prepare data for bulk update
        fields_to_update = [
            field
            for field in self.child.Meta.fields
            if field not in self.child.Meta.read_only_fields
        ]

        # Update instances
        updated_instances = []
        for data in validated_data:
            instance = instance_mapping.get(data["id"])
            if instance:
                for field in fields_to_update:
                    if field in data:
                        setattr(instance, field, data[field])
                updated_instances.append(instance)

        # Perform bulk update in a transaction
        with transaction.atomic():
            DynamicField.objects.bulk_update(
                updated_instances,
                fields=[f for f in fields_to_update if f != "id"],
            )

        return updated_instances


# Assign the custom ListSerializer to the serializer
class UpdateDynamicFieldSerializer(UpdateDynamicFieldSerializer):
    class Meta(UpdateDynamicFieldSerializer.Meta):
        list_serializer_class = BulkUpdateDynamicFieldListSerializer


class DynamicFieldGroupSerializer(serializers.ModelSerializer):
    """Serializer for DynamicFieldGroup model"""

    company = serializers.PrimaryKeyRelatedField(queryset=Company.objects.all())
    tab = serializers.PrimaryKeyRelatedField(queryset=DynamicFieldTab.objects.all())
    creator = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())
    fields = DynamicFieldSerializer(many=True, read_only=True)

    class Meta:
        model = DynamicFieldGroup
        fields = [
            "id",
            "company",
            "name",
            "is_mandatory",
            "is_fixed",
            "template",
            "creator",
            "tab",
            "position",
            "created_at",
            "updated_at",
            "fields",
        ]
        read_only_fields = ["created_at", "updated_at"]


class CreateDynamicFieldGroupSerializer(serializers.ModelSerializer):
    """Serializer for DynamicFieldGroup model"""

    tab = serializers.PrimaryKeyRelatedField(
        queryset=DynamicFieldTab.objects.none(),
    )  # Temporary empty queryset
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    position = serializers.IntegerField(required=False)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Dynamically set the queryset for 'tab' based on the request context
        if "request" in self.context:
            company = self.context["request"].user.membership.company
            self.fields["tab"].queryset = DynamicFieldTab.objects.filter(
                company=company,
            )

    class Meta:
        model = DynamicFieldGroup
        fields = [
            "id",
            "name",
            "creator",
            "tab",
            "position",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


class UpdateDynamicFieldGroupSerializer(serializers.ModelSerializer):
    """Serializer for DynamicFieldGroup model"""

    creator = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = DynamicFieldGroup
        fields = [
            "id",
            "name",
            "creator",
            "tab",
            "position",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


class DynamicFieldTabSerializer(serializers.ModelSerializer):
    """Serializer for DynamicFieldTab model"""

    company = serializers.PrimaryKeyRelatedField(queryset=Company.objects.all())
    creator = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())
    groups = DynamicFieldGroupSerializer(many=True, read_only=True)
    no_groups_dynamic_fields = DynamicFieldSerializer(many=True, read_only=True)

    class Meta:
        model = DynamicFieldTab
        fields = [
            "id",
            "company",
            "name",
            "template",
            "is_mandatory",
            "is_fixed",
            "module",
            "creator",
            "position",
            "created_at",
            "updated_at",
            "groups",
            "no_groups_dynamic_fields",
        ]
        read_only_fields = ["created_at", "updated_at"]


class CreateDynamicFieldTabSerializer(serializers.ModelSerializer):
    """Serializer for DynamicFieldTab model"""

    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    position = serializers.IntegerField(required=False)

    class Meta:
        model = DynamicFieldTab
        fields = [
            "id",
            "name",
            "module",
            "creator",
            "position",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]


class UpdateDynamicFieldTabSerializer(serializers.ModelSerializer):
    """Serializer for DynamicFieldTab model"""

    creator = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = DynamicFieldTab
        fields = [
            "id",
            "name",
            "module",
            "creator",
            "position",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at", "module"]


class BulkUpdateDynamicFieldTabSerializer(serializers.ModelSerializer):
    """Serializer for DynamicFieldTab model"""

    id = serializers.IntegerField()  # Ensure id is an integer
    creator = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = DynamicFieldTab
        fields = [
            "id",
            "module",
            "creator",
            "position",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at", "module"]


class BulkUpdateDynamicFieldGroupSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField()
    tab = serializers.PrimaryKeyRelatedField(
        queryset=DynamicFieldTab.objects.all(),
        required=False,
    )
    position = serializers.IntegerField(required=False)

    class Meta:
        model = DynamicFieldGroup
        fields = ["id", "tab", "position"]


class BulkUpdateDynamicFieldSerializer(serializers.ModelSerializer):
    """Serializer for DynamicField model"""

    id = serializers.IntegerField()
    tab = serializers.PrimaryKeyRelatedField(queryset=DynamicFieldTab.objects.none())
    group = serializers.PrimaryKeyRelatedField(
        queryset=DynamicFieldGroup.objects.none(),
        allow_null=True,
    )
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    position = serializers.IntegerField(required=False)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Dynamically set the queryset for 'tab' based on the request context
        if "request" in self.context:
            company = self.context["request"].user.membership.company
            self.fields["tab"].queryset = DynamicFieldTab.objects.filter(
                company=company,
            )
            self.fields["group"].queryset = DynamicFieldGroup.objects.filter(
                company=company,
            )

    class Meta:
        model = DynamicField
        fields = [
            "id",
            "position",
            "tab",
            "group",
            "is_active",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at", "creator"]


class RequiredDynamicFieldSerializer(serializers.ModelSerializer):
    class Meta:
        model = DynamicField
        fields = ["id", "name", "module", "is_required"]
