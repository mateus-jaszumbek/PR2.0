from django.apps import AppConfig


class CompaniesConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "portalderepasse.companies"

    def ready(self):
        try:
            from . import signals
        except ImportError:
            pass
