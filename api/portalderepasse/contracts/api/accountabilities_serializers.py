from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from portalderepasse.contracts.models import ContractAccountability


class ContractAccountabilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = ContractAccountability
        fields = [
            "id",
            "type",
            "date",
            "source",
            "description",
            "value_cents",
            "contract",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "creator", "created_at", "updated_at"]

    def validate(self, data):
        # Additional validation if needed, e.g., ensure value_cents > 0
        if data["value_cents"] <= 0:
            raise serializers.ValidationError(_("Value cents must be positive."))
        return data
