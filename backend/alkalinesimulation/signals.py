from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Simulation
from .calculations import save_simulation_results

@receiver(post_save, sender=Simulation)
def create_results_after_simulation(sender, instance, created, **kwargs):
    if created:
        save_simulation_results(instance, instance.alkaline_input)
