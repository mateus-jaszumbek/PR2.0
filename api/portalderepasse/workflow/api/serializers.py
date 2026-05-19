from django.contrib.auth import get_user_model
from rest_framework import serializers

from portalderepasse.communications.api.serializers import SimpleCommunicationSerializer
from portalderepasse.communications.models import Communication
from portalderepasse.workflow.models import WorkflowGroup
from portalderepasse.workflow.models import WorkflowStage

User = get_user_model()


class WorkflowStageSerializer(serializers.ModelSerializer):
    communications = SimpleCommunicationSerializer(many=True)

    class Meta:
        model = WorkflowStage
        fields = [
            "id",
            "name",
            "description",
            "deadline_days",
            "progress_percent",
            "validations",
            "communications",
            "template",
            "module",
            "group",
            "company",
            "position",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "creator",
            "company",
        ]


class CreateWorkflowStageSerializer(serializers.ModelSerializer):
    communications = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Communication.objects.all(),
        write_only=True,
        required=False,
    )

    class Meta:
        model = WorkflowStage
        fields = [
            "id",
            "name",
            "description",
            "deadline_days",
            "progress_percent",
            "validations",
            "communications",
            "module",
            "group",
            "position",
            "creator",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "creator",
        ]

    def create(self, validated_data):
        """Create an WorkflowStage instance and its related objects."""
        # Pop nested data
        communications = validated_data.pop("communications", None)

        workflow_stage = super().create(validated_data)

        # Update communications
        if communications is not None:
            workflow_stage.communications.set(communications, clear=True)

        return workflow_stage


class UpdateWorkflowStageSerializer(serializers.ModelSerializer):
    communications = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Communication.objects.all(),
        write_only=True,
        required=False,
    )

    class Meta:
        model = WorkflowStage
        fields = [
            "id",
            "name",
            "description",
            "deadline_days",
            "progress_percent",
            "validations",
            "communications",
            "group",
            "position",
            "creator",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "creator",
        ]

    def update(self, instance, validated_data):
        """Update an WorkflowStage instance and its related objects."""
        # Pop nested data
        communications = validated_data.pop("communications", None)

        # Update scalar fields on the WorkflowStage instance (if any)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Update communications
        if communications is not None:
            instance.communications.set(communications, clear=True)

        return instance


class SimpleWorkflowGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkflowGroup
        fields = [
            "id",
            "name",
            "template",
            "is_active",
            "module",
            "company",
            "position",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "creator",
            "company",
        ]


class WorkflowGroupSerializer(serializers.ModelSerializer):
    stages = WorkflowStageSerializer(many=True, read_only=True)

    class Meta:
        model = WorkflowGroup
        fields = [
            "id",
            "name",
            "template",
            "is_active",
            "module",
            "company",
            "position",
            "creator",
            "created_at",
            "updated_at",
            "stages",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "creator",
            "company",
        ]


class CreateWorkflowGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkflowGroup
        fields = [
            "id",
            "name",
            "is_active",
            "module",
            "position",
            "creator",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "creator",
        ]


class UpdateWorkflowGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkflowGroup
        fields = [
            "id",
            "name",
            "is_active",
            "position",
            "creator",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "creator",
        ]
