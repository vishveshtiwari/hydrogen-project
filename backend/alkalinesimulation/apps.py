from django.apps import AppConfig


class AlkalinesimulationConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'alkalinesimulation'

def ready(self):
    import alkalinesimulation.signals