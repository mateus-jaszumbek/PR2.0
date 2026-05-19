from django.db.models.signals import post_save
from django.dispatch import receiver

from portalderepasse.companies.models import Company
from portalderepasse.dynamic_fields.utils.dynamic_template_sync import (
    sync_dynamic_templates,
)


@receiver(post_save, sender=Company)
def create_dynamic_field(sender, instance, created, **kwargs):
    if created:
        sync_dynamic_templates(company_id=instance.id)
