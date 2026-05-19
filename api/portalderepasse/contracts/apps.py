from django.apps import AppConfig


class ContractsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "portalderepasse.contracts"

    def ready(self):
        try:
            from . import signals
        except ImportError:
            pass
