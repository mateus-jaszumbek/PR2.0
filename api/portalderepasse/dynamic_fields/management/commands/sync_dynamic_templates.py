# portalderepasse/management/commands/sync_dynamic_templates.py

from django.core.management.base import BaseCommand

from portalderepasse.dynamic_fields.utils.dynamic_template_sync import (
    sync_dynamic_templates,
)


class Command(BaseCommand):
    help = (
        "Synchronizes dynamic field templates with actual instances for all companies"
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--company",
            type=int,
            help="Sync templates for a specific company ID only",
        )

    def handle(self, *args, **options):
        company_id = options.get("company")
        sync_dynamic_templates(
            company_id=company_id,
            stdout=self.stdout,
            style=self.style,
        )
