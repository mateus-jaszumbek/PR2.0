from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db.models import Q

from portalderepasse.communications.models import Communication
from portalderepasse.communications.models import CommunicationTemplate

User = get_user_model()


class Command(BaseCommand):
    help = "Populate communication templates"

    def handle(self, *args, **options):
        delete_all_templates()
        self.stdout.write("Templates deleted")

        populate_communication_templates()
        self.stdout.write("Communication templates created")


def delete_all_templates():
    communication_query = Q(is_mandatory=True) | Q(is_staff_communication=True)
    CommunicationTemplate.objects.filter(communication_query).delete()
    Communication.objects.filter(Q(company=None) & communication_query).delete()


def populate_communication_templates():
    creator = User.objects.filter(is_staff=True).first()

    communications_data = [
        {
            "code": "verify-email",
            "name": "Verify email",
            "description": "Email verify Portal de Repasse",
            "is_system_communication": True,
            "is_active": True,
        },
        {
            "code": "registration-invite",
            "name": "Registration invite",
            "description": "Users registration invite",
            "is_system_communication": True,
            "is_active": True,
        },
        {
            "code": "account-activation",
            "name": "Account activation",
            "description": "Account activation Portal de Repasse",
            "is_system_communication": True,
            "is_active": True,
        },
        {
            "code": "reset-password",
            "name": "Reset password",
            "description": "Reset Portal de Repasse password",
            "is_system_communication": True,
            "is_active": True,
        },
    ]

    for communication_data in communications_data:
        CommunicationTemplate.objects.create(
            code=communication_data.get("code"),
            name=communication_data.get("name"),
            description=communication_data.get("description"),
            is_active=communication_data.get("is_active"),
            is_system_communication=communication_data.get("is_system_communication"),
            is_mandatory=True,
            is_whatsapp_supported=False,
            is_whatsapp_active=False,
            is_email_supported=True,
            is_email_active=True,
            creator=creator,
        )
