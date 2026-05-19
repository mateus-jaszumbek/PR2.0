from django.core.management.base import BaseCommand
from django.core.management.base import OutputWrapper
from django.db import transaction
from django.db.models import Q

from portalderepasse.communications.models import Communication
from portalderepasse.communications.models import CommunicationTemplate


class Command(BaseCommand):
    help = "Synchronizes communications templates with actual instances"

    def handle(self, *args, **options):
        def write_output(message, level="INFO"):
            if self.stdout:
                if isinstance(self.stdout, OutputWrapper) and self.style:
                    if level == "SUCCESS":
                        self.stdout.write(self.style.SUCCESS(message))
                    elif level == "WARNING":
                        self.stdout.write(self.style.WARNING(message))
                    elif level == "ERROR":
                        self.stdout.write(self.style.ERROR(message))
                    else:
                        self.stdout.write(message)
                else:
                    self.stdout.write(message)

        try:
            with transaction.atomic():
                communication_templates = CommunicationTemplate.objects.filter(
                    Q(is_mandatory=True) | Q(is_staff_communication=True),
                )

                for communication_template in communication_templates.all():
                    Communication.objects.create(
                        code=communication_template.code,
                        name=communication_template.name,
                        description=communication_template.description,
                        is_active=communication_template.is_active,
                        is_system_communication=communication_template.is_system_communication,
                        is_mandatory=communication_template.is_mandatory,
                        is_whatsapp_supported=communication_template.is_whatsapp_supported,
                        is_whatsapp_active=communication_template.is_whatsapp_active,
                        is_email_supported=communication_template.is_email_supported,
                        is_email_active=communication_template.is_email_active,
                        creator=communication_template.creator,
                    )

                write_output(
                    "Successfully synchronized all workflow templates",
                    "SUCCESS",
                )

        except Exception as e:
            write_output(f"Error during synchronization: {e!s}", "ERROR")
            raise
