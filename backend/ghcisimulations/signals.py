from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Simulation, GhciParameter, GhciEnergyMix, GhciNonReCaptivePower, EmissionResults
from .calculations import calculate_ghci_emissions

@receiver(post_save, sender=GhciParameter)
@receiver(post_save, sender=GhciEnergyMix)
@receiver(post_save, sender=GhciNonReCaptivePower)
def update_simulation_status(sender, instance, **kwargs):
    """
    Update the simulation status when parameters are saved or updated.
    """
    simulation = instance.simulation
    simulation.status = 'parameters_updated'
    simulation.save()

@receiver(post_save, sender=Simulation)
def create_emission_results(sender, instance, created, **kwargs):
    """
    Create emission results when a new simulation is created.
    """
    if created:
        EmissionResults.objects.create(simulation=instance)