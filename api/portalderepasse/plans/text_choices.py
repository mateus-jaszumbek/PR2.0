from django.db import models
from django.utils.translation import gettext as _


class BillingInterval(models.TextChoices):
    MONTHLY = "monthly", _("Monthly")
    QUARTERLY = "quarterly", _("Quarterly")
    SEMIANNUALLY = "semiannually", _("Semiannually")
    ANNUALLY = "annually", _("Annually")
