from django.apps import AppConfig


class AnalysisConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "portalderepasse.analysis"

    def ready(self):
        try:
            from . import signals
        except ImportError:
            pass
