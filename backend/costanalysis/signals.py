from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Simulation, General, PlantPerformance, Tariffs, WaterSystem, StorageDispensing, Site, DirectCAPEX, IndirectOwner, FixedOPEX, PemResults, AlkalineResults, SolidOxideResults, BiomassResults
from .calculations import calculate_cost_analysis

@receiver(post_save, sender=General)
@receiver(post_save, sender=PlantPerformance)
@receiver(post_save, sender=Tariffs)
@receiver(post_save, sender=WaterSystem)
@receiver(post_save, sender=StorageDispensing)
@receiver(post_save, sender=Site)
@receiver(post_save, sender=DirectCAPEX)
@receiver(post_save, sender=IndirectOwner)
@receiver(post_save, sender=FixedOPEX)
def update_simulation_status(sender, instance, **kwargs):
    """
    Update the simulation status when parameters are saved or updated.
    """
    simulation = instance.simulation
    simulation.status = 'parameters_updated'
    simulation.save()

@receiver(post_save, sender=Simulation)
def create_results(sender, instance, created, **kwargs):
    """
    Create result entries when a new simulation is created.
    """
    if created:
        if instance.simulation_type == 'pem':
            PemResults.objects.create(simulation=instance)
        elif instance.simulation_type == 'alkaline':
            AlkalineResults.objects.create(simulation=instance)
        elif instance.simulation_type == 'solid_oxide':
            SolidOxideResults.objects.create(simulation=instance)
        elif instance.simulation_type == 'biomass':
            BiomassResults.objects.create(simulation=instance)