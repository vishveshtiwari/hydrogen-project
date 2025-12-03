from django.apps import AppConfig


class GhcisimulationsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'ghcisimulations'

def ready(self):
    import ghcisimulations.signals