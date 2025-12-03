from django.apps import AppConfig


class PemsimulationConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'pemsimulation'

def ready(self):
    import pemsimulation.signals
