from rest_framework import serializers

from portalderepasse.communications.models import Communication


class SimpleCommunicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Communication
        fields = [
            "id",
            "name",
            "description",
            "module",
            "is_active",
            "send_to_client",
            "send_to_partner",
            "send_to_responsible",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "created_at",
            "updated_at",
            "creator",
            "company",
        ]


class CommunicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Communication
        fields = [
            "id",
            "name",
            "description",
            "position",
            "module",
            "is_active",
            "send_to_client",
            "send_to_partner",
            "send_to_responsible",
            "is_whatsapp_active",
            "is_email_active",
            "is_notification_active",
            "email_subject",
            "email_body",
            "whatsapp_body",
            "notification_body",
            "creator",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "created_at",
            "updated_at",
            "creator",
            "company",
        ]


class CreateCommunicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Communication
        fields = [
            "id",
            "name",
            "description",
            "position",
            "module",
            "is_active",
            "send_to_client",
            "send_to_partner",
            "send_to_responsible",
            "is_whatsapp_active",
            "is_email_active",
            "is_notification_active",
            "email_subject",
            "email_body",
            "whatsapp_body",
            "notification_body",
        ]


class UpdateCommunicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Communication
        fields = [
            "id",
            "name",
            "description",
            "position",
            "is_active",
            "send_to_client",
            "send_to_partner",
            "send_to_responsible",
            "is_whatsapp_active",
            "is_email_active",
            "is_notification_active",
            "email_subject",
            "email_body",
            "whatsapp_body",
            "notification_body",
        ]
