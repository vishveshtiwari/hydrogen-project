from django.db import models
from django.conf import settings
from accounts.models import ProductionMethod

class Simulation(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="alkaline_simulations")
    method = models.ForeignKey(ProductionMethod, on_delete=models.CASCADE, related_name="alkaline_simulations")
    simulation_type = models.CharField(max_length=50, default="alkaline")
    name = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    simulation_number = models.PositiveIntegerField(blank=True, null=True)

    class Meta:
        unique_together = ('user', 'simulation_number')

class AlkalineInput(models.Model):
    simulation = models.ForeignKey(Simulation, on_delete=models.CASCADE)
    operating_days = models.FloatField()
    water_consumption = models.FloatField()
    electricity_consumption = models.FloatField()
    embodied_emission = models.FloatField()
    plant_capacity = models.FloatField()
    oxygen_production = models.FloatField()
    hydrogen_production = models.FloatField()
    fugitive_emission = models.FloatField()
    water_source = models.CharField(max_length=50)
    water_source_emission = models.FloatField()

class EnergyGridMix(models.Model):
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE)
    biomass = models.FloatField()
    coal = models.FloatField()
    hydroelectric = models.FloatField()
    oil_gas = models.FloatField()
    nuclear = models.FloatField()
    solar = models.FloatField()
    wind = models.FloatField()
    td_losses = models.FloatField()

class EnergySourceMix(models.Model):
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="energy_source_mix")
    grid = models.FloatField(default=100)
    biomass = models.FloatField(default=0)
    coal = models.FloatField(default=0)
    hydroelectric = models.FloatField(default=0)
    natural_gas = models.FloatField(default=0)
    nuclear = models.FloatField(default=0)
    oil = models.FloatField(default=0)
    solar = models.FloatField(default=0)
    wind = models.FloatField(default=0)

    def total_percentage(self):
        return (
            self.grid + self.biomass + self.coal + self.hydroelectric +
            self.natural_gas + self.nuclear + self.oil + self.solar + self.wind
        )




class EmissionResults(models.Model):
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="alkaline_emissionresults")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    method = models.ForeignKey(ProductionMethod, on_delete=models.CASCADE, related_name="alkaline_emission_results")
    electricity = models.FloatField()
    fugitive_emission = models.FloatField()
    water_source = models.FloatField()
    embodied_alkaline = models.FloatField()
    embodied_re = models.FloatField()
    total_emission_per_kg = models.FloatField()
    total_annual_emission = models.FloatField()
    scope1 = models.FloatField()
    scope2 = models.FloatField()
    scope3 = models.FloatField()
