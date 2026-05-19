from django.db.models.signals import pre_save
from django.dispatch import receiver

from portalderepasse.analysis.models import Analysis
from portalderepasse.companies.models import CompanyModuleCounter


@receiver(pre_save, sender=Analysis)
def define_analysis_number(sender, instance, **kwargs):
    if not instance.number:
        try:
            counter = instance.company.module_counter.get(
                module=CompanyModuleCounter.ANALYSIS,
            )
            instance.number = counter.generate_next_number()
        except CompanyModuleCounter.DoesNotExist:
            pass
