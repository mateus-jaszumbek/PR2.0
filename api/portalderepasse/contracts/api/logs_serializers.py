from rest_framework import serializers

from portalderepasse.contracts.models import ContractLog
from portalderepasse.users.api.serializers import UserSerializer
from portalderepasse.users.api.serializers import VerySimpleUserSerializer
from portalderepasse.workflow.api.serializers import WorkflowStageSerializer


class CreateContractLogSerializer(serializers.ModelSerializer):
    creator = UserSerializer(read_only=True)
    send_communications = serializers.BooleanField(
        write_only=True,
        required=False,
        default=False,
    )

    class Meta:
        model = ContractLog
        fields = [
            "id",
            "contract",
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


class SimpleContractLogSerializer(serializers.ModelSerializer):
    from_stage = WorkflowStageSerializer(read_only=True)
    to_stage = WorkflowStageSerializer(read_only=True)
    creator = VerySimpleUserSerializer(read_only=True)

    class Meta:
        model = ContractLog
        fields = [
            "id",
            "contract",
            "from_stage",
            "to_stage",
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
            "contract",
            "created_at",
            "updated_at",
        ]


class ContractLogSerializer(serializers.ModelSerializer):
    from_stage = WorkflowStageSerializer(read_only=True)
    to_stage = WorkflowStageSerializer(read_only=True)
    creator = VerySimpleUserSerializer(read_only=True)
    previous_log = SimpleContractLogSerializer()

    class Meta:
        model = ContractLog
        fields = [
            "id",
            "contract",
            "from_stage",
            "to_stage",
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
            "contract",
            "created_at",
            "updated_at",
        ]
