from django.apps import AppConfig


class SolidoxidesimulationsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "solidoxidesimulations"

    def ready(self):
        # Import signal handlers so Django wires them up when the app loads.
        import solidoxidesimulations.signals  # noqa: F401
