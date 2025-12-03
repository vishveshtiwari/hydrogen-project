
from django.db import models
from django.conf import settings
from accounts.models import ProductionMethod
from datetime import datetime

class Simulation(models.Model):
    SIMULATION_TYPES = (
        ('pem', 'PEM Electrolysis'),
        ('alkaline', 'Alkaline Electrolysis'),
        ('solid_oxide', 'Solid Oxide Electrolysis'),
    )
    
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ghci_simulations")
    method = models.ForeignKey(ProductionMethod, on_delete=models.CASCADE, related_name="ghci_simulations")
    name = models.CharField(max_length=255, help_text="Simulation name")
    simulation_type = models.CharField(max_length=50, choices=SIMULATION_TYPES, default="pem")
    start_date = models.DateField()
    end_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    simulation_number = models.PositiveIntegerField(blank=True, null=True)
    hydrogen_production = models.FloatField(help_text="Hydrogen production in tons")

    class Meta:
        unique_together = ('user', 'simulation_number')
    
    def calculate_operating_days(self):
        """Calculate operating days based on start and end date"""
        if self.start_date and self.end_date:
            delta = self.end_date - self.start_date
            return delta.days
        return 0

# Common models for all simulation types
class WaterConsumption(models.Model):
    WATER_TYPE_CHOICES = (
        ('tap', 'Tap Water'),
        ('ground', 'Ground Water'),
        ('surface', 'Surface Water'),
        ('desalinated', 'Sea Water'),
        ('recycled', 'Waste Water'),
    )
    
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="water_consumption")
    water_type = models.CharField(max_length=20, choices=WATER_TYPE_CHOICES)
    water_type_emission_factor = models.FloatField(help_text="Water Type Emission Factor")
    water_treatment_material_ef = models.FloatField(help_text="Water Treatment Material Emission Factor")
    electrolyzer_raw_water_consumption = models.FloatField(help_text="Electrolyzer Raw Water Consumption in Kg H2O per kg H2")
    cooling_raw_water_consumption = models.FloatField(help_text="Cooling Raw Water Consumption in Kg H2O per kg H2")
    
    # Plant requirement fields (calculated and stored)
    electrolyzer_plant_requirement = models.FloatField(help_text="Electrolyzer Plant Requirement in Kg", default=0)
    cooling_plant_requirement = models.FloatField(help_text="Cooling Plant Requirement in Kg", default=0)
    total_water_consumption = models.FloatField(help_text="Total Water Consumption in Kg", default=0)
    
    def calculate_plant_requirements(self, hydrogen_production):
        """Calculate plant requirements based on hydrogen production"""
        self.electrolyzer_plant_requirement = self.electrolyzer_raw_water_consumption * hydrogen_production * 1000
        self.cooling_plant_requirement = self.cooling_raw_water_consumption * hydrogen_production * 1000
        self.total_water_consumption = self.electrolyzer_plant_requirement + self.cooling_plant_requirement

class ElectricityInput(models.Model):
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="electricity_input")
    water_treatment_electricity = models.FloatField(help_text="Water treatment Electricity Consumption in kWh/Kg H2")
    electrolyzer_electricity = models.FloatField(help_text="Electrolyzer Electricity Consumption in kWh/Kg H2")
    drying_purification_electricity = models.FloatField(help_text="Drying and Purification in kWh/Kg H2")
    compression_electricity = models.FloatField(help_text="Compression Electricity Consumption in kWh/Kg H2")
    indian_grid_ef = models.FloatField(help_text="Indian Grid Emission Factor")
    non_re_captive_power_ef = models.FloatField(help_text="Non RE Captive Power Emission Factor")
    td_losses = models.FloatField(help_text="T&D Losses")
    
    # Only for Solid Oxide
    thermal_energy_consumption = models.FloatField(null=True, blank=True, help_text="Thermal Energy Consumption in kWh/Kg H2")
    fuel_ef = models.FloatField(null=True, blank=True, help_text="Fuel Emission Factor in KgCO2e/Kg Fuel")
    
    @property
    def total_electricity_consumption(self):
        """Calculate total electricity consumption"""
        return (
            self.water_treatment_electricity + 
            self.electrolyzer_electricity + 
            self.drying_purification_electricity + 
            self.compression_electricity
        )

class EnergySupply(models.Model):
    ELECTRICITY_MODE_CHOICES = (
        ("total", "Calculated"),
        ("meter", "Meter Reading"),
    )

    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="energy_supply")
    renewable_energy = models.FloatField(help_text="Renewable energy in kWh")
    grid_electricity = models.FloatField(help_text="Grid electricity in kWh")
    non_re_captive_power = models.FloatField(help_text="NonRE captive power in kWh")
    electricity_mode = models.CharField(max_length=10, choices=ELECTRICITY_MODE_CHOICES, default="total")
    meter_reading = models.FloatField(default=0, help_text="Meter reading input in kWh")
    
    # Only for Solid Oxide
    thermal_energy = models.FloatField(null=True, blank=True, help_text="Thermal Energy in kWh")
    
    @property
    def total_electricity_consumption(self):
        """Calculate total electricity consumption"""
        if self.electricity_mode == "meter" and self.meter_reading:
            return self.meter_reading
        return self.renewable_energy + self.grid_electricity + self.non_re_captive_power

class NonReCaptivePower(models.Model):
    FUEL_CHOICES = (
        ('coal', 'Coal'),
        ('lignite', 'Lignite'),
        ('natural_gas', 'Natural Gas'),
    )
    
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="non_re_captive_power")
    grid_connected = models.BooleanField(default=False, help_text="Grid Connected (yes/no)")
    fuel_type = models.CharField(max_length=20, choices=FUEL_CHOICES)
    fuel_quantity = models.FloatField(help_text="Fuel Quantity in Kg/kWh")

class ThermalEnergy(models.Model):
    SOURCE_CHOICES = (
        ('waste_heat', 'Waste Heat'),
        ('solar_thermal', 'Solar Thermal(CSP)'),
        ('boiler', 'Boiler/Combustion'),
    )
    
    FUEL_CHOICES = (
        ('coal', 'Coal'),
        ('bio_diesel', 'BioDiesel'),
        ('natural_gas', 'Natural Gas'),
        ('biomass', 'Biomass'),
        ('lignite', 'Lignite'),
    )
    
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="thermal_energy")
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES)
    fuel_type = models.CharField(max_length=20, choices=FUEL_CHOICES)
    fuel_quantity = models.FloatField(help_text="Fuel Quantity in Kg/kWh")

# Results models for each simulation type
class PemResults(models.Model):
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="pem_results")
    grid_emission = models.FloatField()
    non_re_captive_power = models.FloatField()
    feed_stock_emission = models.FloatField()
    electricity_emission = models.FloatField()
    material_emission = models.FloatField()
    coproduct_emission = models.FloatField()
    total_emission = models.FloatField()
    total_annual_emission = models.FloatField()

class AlkalineResults(models.Model):
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="alkaline_results")
    grid_emission = models.FloatField()
    non_re_captive_power = models.FloatField()
    feed_stock_emission = models.FloatField()
    electricity_emission = models.FloatField()
    steam_emission = models.FloatField()
    material_emission = models.FloatField()
    coproduct_emission = models.FloatField()
    total_emission = models.FloatField()
    total_annual_emission = models.FloatField()

class SolidOxideResults(models.Model):
    simulation = models.OneToOneField(Simulation, on_delete=models.CASCADE, related_name="solid_oxide_results")
    grid_emission = models.FloatField()
    non_re_captive_power = models.FloatField()
    feed_stock_emission = models.FloatField()
    electricity_emission = models.FloatField()
    steam_emission = models.FloatField()
    material_emission = models.FloatField()
    coproduct_emission = models.FloatField()
    total_emission = models.FloatField()
    total_annual_emission = models.FloatField()
    total_energy_output = models.FloatField(null=True, blank=True, default=0)
    allocation_ratio = models.FloatField(null=True, blank=True, default=0)
    