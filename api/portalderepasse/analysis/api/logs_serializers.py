from rest_framework import serializers

from portalderepasse.analysis.models import AnalysisLog
from portalderepasse.users.api.serializers import UserSerializer
from portalderepasse.users.api.serializers import VerySimpleUserSerializer
from portalderepasse.workflow.api.serializers import WorkflowStageSerializer


class CreateAnalysisLogSerializer(serializers.ModelSerializer):
    creator = UserSerializer(read_only=True)
    send_communications = serializers.BooleanField(
        write_only=True,
        required=False,
        default=False,
    )

    class Meta:
        model = AnalysisLog
        fields = [
            "id",
            "analysis",
            "from_stage",
            "to_stage",
            "reason",
            "note",
            "type",
            "creator",
            "created_at",
            "updated_at",
            "send_communications",
        ]
        read_only_fields = [
            "id",
            "creator",
            "created_at",
            "updated_at",
        ]

    def create(self, validated_data):
        return super().create(validated_data)


class SimpleAnalysisLogSerializer(serializers.ModelSerializer):
    from_stage = WorkflowStageSerializer(read_only=True)
    to_stage = WorkflowStageSerializer(read_only=True)
    creator = VerySimpleUserSerializer(read_only=True)

    class Meta:
        model = AnalysisLog
        fields = [
            "id",
            "analysis",
            "from_stage",
            "to_stage",
            "deadline_at",
            "reason",
            "note",
            "type",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "creator",
            "analysis",
            "created_at",
            "updated_at",
        ]


class AnalysisLogSerializer(serializers.ModelSerializer):
    from_stage = WorkflowStageSerializer(read_only=True)
    to_stage = WorkflowStageSerializer(read_only=True)
    creator = VerySimpleUserSerializer(read_only=True)
    previous_log = SimpleAnalysisLogSerializer()

    class Meta:
        model = AnalysisLog
        fields = [
            "id",
            "analysis",
            "from_stage",
            "to_stage",
            "deadline_at",
            "reason",
            "note",
            "type",
            "creator",
            "created_at",
            "updated_at",
            "previous_log",
        ]
        read_only_fields = [
            "id",
            "creator",
            "analysis",
            "created_at",
            "updated_at",
        ]
