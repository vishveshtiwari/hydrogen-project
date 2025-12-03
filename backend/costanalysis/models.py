from django.db import models
from django.conf import settings
from accounts.models import ProductionMethod
from datetime import datetime

class Simulation(models.Model):
    SIMULATION_TYPES = (
        ('CostAnalysisPEM', 'PEM Electrolysis'),
        ('CostAnalysisAlkaline', 'Alkaline Electrolysis'),
        ('CostAnalysisSolidOxide', 'Solid Oxide Electrolysis'),
        ('CostAnalysisBiomass', 'Biomass Gassification'),
    )
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="cost_analysis_simulations")
    method = models.ForeignKey(ProductionMethod, on_delete=models.CASCADE, related_name="cost_analysis_simulations")
    name = models.CharField(max_length=255, blank=True)
    simulation_type = models.CharField(max_length=50, choices=SIMULATION_TYPES, default="CostAnalysisPEM")
    created_at = models.DateTimeField(auto_now_add=True)
    simulation_number = models.PositiveIntegerField(blank=True, null=True)

    class Meta:
        unique_together = ('user', 'simulation_number')

class General(models.Model):
    currency = models.CharField(max_length=10)
    discount_rate = models.FloatField()
    asset_life = models.IntegerField()
    capacity_factor = models.FloatField()
    target_capacity_override = models.FloatField()  

class PlantPerformance(models.Model):
    electrolyzer_nameplate_power = models.FloatField()
    specific_electricity_electrolysis = models.FloatField()
    specific_electricity_compression_and_aux = models.FloatField()

class Tariffs(models.Model):
    Electricity_Tariff = models.FloatField()
    water_tariff = models.FloatField()
    wastewater_tariff = models.FloatField()
    consumables_and_chemicals = models.FloatField()

class WaterSystem(models.Model):
   ground_water_feed = models.FloatField()
   ro_product_water = models.FloatField()
   ro_ug_storage = models.FloatField()
   fire_water = models.FloatField()

class StorageDispensing(models.Model):
    dispensing_stations = models.IntegerField()
    dispensing_combined_flow_rate = models.FloatField()
    type3_cylinders = models.IntegerField()
    type4_cylinders = models.IntegerField()

class Site(models.Model):
    land_area = models.FloatField()

class DirectCAPEX(models.Model):
    land_cost_per_acre = models.FloatField()
    civil_site_development = models.FloatField()
    pem_electrolyzer_package_1mw = models.FloatField()
    rectifier_dc_power_system = models.FloatField()
    transformer_switchgear = models.FloatField()
    compressor_system_delivery_pressure = models.FloatField()
    ro_plant_200lh = models.FloatField()
    ug_ro_water_tank_225000l = models.FloatField()
    railway_siding_works = models.FloatField()
    dispensing_stations_2units = models.FloatField()
    type3_cylinder_unit_cost = models.FloatField()
    type4_cylinder_unit_cost = models.FloatField()
    cooling_system_ethylene_glycol = models.FloatField()
    piping_valves_instruments = models.FloatField()
    c_and_i_scada_analyzers = models.FloatField()
    safety_systems_detectors_esd_vent_stack = models.FloatField()
    electrical_interconnects_cabling = models.FloatField()
    buildings_enclosures = models.FloatField()

class IndirectOwner(models.Model):
    engineering_pm_percent_direct = models.FloatField()
    installation_commissioning_percent_direct = models.FloatField()
    freight_logistics_percent_direct = models.FloatField()
    contingency_percent_direct = models.FloatField()
    permits_environmental = models.FloatField()
    insurance_during_construction = models.FloatField()
    financing_idc_percent_direct = models.FloatField()

class FixedOPEX(models.Model):
    operations_staff_heads = models.IntegerField()
    avg_salary_per_head = models.FloatField()
    routine_maintenance_percent_direct_yr = models.FloatField()
    insurance_property_taxes_percent_total_capex_yr = models.FloatField()
    stack_replacement_cost_percent_electrolyzer_pkg = models.FloatField()
    stack_replacement_interval_years = models.FloatField()


# Unified Result model for all methods
class Result(models.Model):
    simulation = models.OneToOneField('Simulation', on_delete=models.CASCADE, related_name='result')
    applied_capacity = models.FloatField(null=True, blank=True)
    annual_hydrogen = models.FloatField(null=True, blank=True)
    total_capex = models.FloatField(null=True, blank=True)
    annualized_capex = models.FloatField(null=True, blank=True)
    fixed_opex = models.FloatField(null=True, blank=True)
    variable_cost = models.FloatField(null=True, blank=True)
    lcoh = models.FloatField(null=True, blank=True)
    capital_recovery_factor = models.FloatField(null=True, blank=True)
    currency = models.CharField(max_length=10, default='USD')
    # Add any other fields needed for all methods

