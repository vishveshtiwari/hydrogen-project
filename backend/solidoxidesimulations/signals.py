"""Signal handlers that keep Solid Oxide simulations predictable."""

from typing import Dict
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from .models import (
	HeatSource,
	Simulation,
	SolidOxideInput,
	WaterSourceEmission,
	EnergySourceMix,
	EnergyGridMix,
)

def _next_simulation_number(instance: Simulation) -> int:
	last_number = (
		Simulation.objects.filter(user=instance.user)
		.exclude(pk=instance.pk)
	.order_by("-simulation_number")
	.values_list("simulation_number", flat=True)
	.first()
	)
	return (last_number or 0) + 1

def _default_input_payload() -> Dict[str, float]:
	return {
		"operating_days": 300.0,
		"plant_capacity": 150.0,
	"oxygen_production": 120.0,
	"hydrogen_production": 60.0,
	"water_consumption": 21.4355,
	"electricity_consumption": 40.0,
	"thermal_consumption": 4.5,
	"embodied_emission": 0.045,
		"fugitive_emission": 0.02,
	}

def _default_energy_source_mix() -> Dict[str, float]:
	return {
		"grid": 100.0,
		"biomass": 0.0,
	"coal": 0.0,
	"hydroelectric": 0.0,
	"natural_gas": 0.0,
	"nuclear": 0.0,
	"oil": 0.0,
	"solar": 0.0,
		"wind": 0.0,
	}

def _default_energy_grid_mix() -> Dict[str, float]:
	return {
		"biomass": 1.48,
		"coal": 73.71,
	"hydroelectric": 8.01,
	"oil_gas": 2.46,
	"nuclear": 2.76,
	"solar": 6.94,
	"wind": 4.64,
	"td_losses": 0.0,
	}

@receiver(pre_save, sender=Simulation)
def assign_simulation_number(sender, instance, **kwargs):
	"""Ensure newly created simulations get a unique sequential number per user."""

	if instance.simulation_number or not instance.user_id:
		return
	instance.simulation_number = _next_simulation_number(instance)

@receiver(post_save, sender=Simulation)
def bootstrap_related_records(sender, instance, created, **kwargs):
	"""Create baseline related objects so downstream API calls always have data."""

	if not created:
		return

	SolidOxideInput.objects.get_or_create(
		simulation=instance,
		defaults=_default_input_payload(),
	)
	WaterSourceEmission.objects.get_or_create(
		simulation=instance,
		defaults={"water_source": "Surface Water", "water_source_emission": 0.00055165},
	)
	HeatSource.objects.get_or_create(
		simulation=instance,
		defaults={"heat_source_type": "Natural Gas", "heat_source_emission": 1.08},
	)
	EnergySourceMix.objects.get_or_create(
		simulation=instance,
		defaults=_default_energy_source_mix(),
	)
	EnergyGridMix.objects.get_or_create(
		simulation=instance,
		defaults=_default_energy_grid_mix(),
	)
