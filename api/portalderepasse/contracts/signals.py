from django.db.models.signals import pre_save
from django.dispatch import receiver

from portalderepasse.companies.models import CompanyModuleCounter
from portalderepasse.contracts.models import Contract


@receiver(pre_save, sender=Contract)
def define_contract_number(sender, instance, **kwargs):
    if not instance.number:
        try:
            counter = instance.company.module_counter.get(
                module=CompanyModuleCounter.CONTRACT,
            )
            instance.number = counter.generate_next_number()
        except CompanyModuleCounter.DoesNotExist:
            pass
