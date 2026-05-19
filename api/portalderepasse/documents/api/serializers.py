from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from rest_framework import serializers

from portalderepasse.documents.models import Document
from portalderepasse.dynamic_fields.models import DynamicField

User = get_user_model()


class DocumentCreateSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    model = serializers.ChoiceField(
        choices=["customer", "analysis", "contract"],
        required=True,
    )
    file = serializers.FileField(required=False)

    class Meta:
        model = Document
        fields = [
            "id",
            "file",
            "creator",
            "model",
            "object_id",
            "dynamic_field",
            "issued_at",
            "expires_at",
            "previous_document",
            "created_at",
            "updated_at",
        ]

    def create(self, validated_data):
        content_type = ContentType.objects.get(model=validated_data.pop("model"))

        if not validated_data.get("file") and not validated_data.get(
            "previous_document",
        ):
            raise serializers.ValidationError("Inform file or previous_document")

        return Document.objects.create(
            content_type=content_type,
            file=(
                validated_data.pop("file")
                if validated_data.get("file")
                else validated_data.get("previous_document").file
            ),
            **validated_data,
        )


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


class DocumentSerializer(serializers.ModelSerializer):
    creator = serializers.PrimaryKeyRelatedField(read_only=True)
    dynamic_field = DynamicFieldSerializer()

    class Meta:
        model = Document
        fields = [
            "id",
            "file",
            "dynamic_field",
            "issued_at",
            "expires_at",
            "previous_document",
            "creator",
            "created_at",
            "updated_at",
        ]
