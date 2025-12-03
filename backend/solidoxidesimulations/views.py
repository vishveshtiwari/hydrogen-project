"""REST API views for Solid Oxide simulations."""

import json
from decimal import Decimal
from types import SimpleNamespace
from typing import Dict, List, Tuple

from django.db import transaction
from django.db.models import Avg
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .calculations import calculate_emission_results
from .models import (
	EmissionResults,
	HeatSource,
	Simulation,
	SolidOxideInput,
	WaterSourceEmission,
	EnergySourceMix,
	EnergyGridMix,
)
from .serializers import SimulationSerializer
from .utils import (
	get_solid_oxide_simulation_input_data,
	get_solid_oxide_simulation_summary,
)


def _safe_float(value, default: float = 0.0) -> float:
	try:
		if value in (None, ""):
			return default
		return float(value)
	except (TypeError, ValueError):
		return default


def _next_simulation_number(user) -> int:
	last_simulation = (
		Simulation.objects.filter(user=user).order_by("-simulation_number").first()
	)
	if not last_simulation:
		return 1
	return last_simulation.simulation_number + 1


def _normalize_energy_source_mix(payload: List[Dict]) -> Tuple[Dict[str, float], Dict[str, float]]:
	"""Return percentages dict and EF values dict."""
	allowed_keys = {
		"grid",
		"biomass",
		"coal",
		"hydroelectric",
		"natural_gas",
		"nuclear",
		"oil",
		"solar",
		"wind",
	}
	prepared = dict.fromkeys(allowed_keys, 0.0)
	ef_values = dict.fromkeys(allowed_keys, 0.0)
	for item in payload or []:
		if not isinstance(item, dict):
			continue
		name = (
			str(item.get("name", ""))
			.strip()
			.replace(" ", "_")
			.replace("-", "_")
			.lower()
		)
		if name in prepared:
			prepared[name] = _safe_float(item.get("percentage"), 0.0)
			ef_values[name] = _safe_float(item.get("ef"), 0.0)
	return prepared, ef_values


def _normalize_energy_grid_mix(payload: List[Dict]) -> Tuple[Dict[str, float], Dict[str, float]]:
	"""Return model defaults plus a mapping of EF values for calculations."""
	name_map = {
		"biomass": ("biomass", "biomass"),
		"coal": ("coal", "coal"),
		"hydroelectric": ("hydroelectric", "hydroelectric"),
		"oil_&_gas": ("oil_gas", "oil"),
		"oil_gas": ("oil_gas", "oil"),
		"natural_gas": (None, "natural_gas"),
		"nuclear": ("nuclear", "nuclear"),
		"solar": ("solar", "solar"),
		"wind": ("wind", "wind"),
		"grid": (None, "grid"),
	}

	defaults = {
		"biomass": 0.0,
		"coal": 0.0,
		"hydroelectric": 0.0,
		"oil_gas": 0.0,
		"nuclear": 0.0,
		"solar": 0.0,
		"wind": 0.0,
		"td_losses": 0.0,
	}
	ef_mapping = {
		"grid": 0.0,
		"biomass": 0.0,
		"coal": 0.0,
		"hydroelectric": 0.0,
		"natural_gas": 0.0,
		"nuclear": 0.0,
		"oil": 0.0,
		"solar": 0.0,
		"wind": 0.0,
	}
	percentage_mapping = {
		"grid": 0.0,
		"biomass": 0.0,
		"coal": 0.0,
		"hydroelectric": 0.0,
		"natural_gas": 0.0,
		"nuclear": 0.0,
		"oil": 0.0,
		"solar": 0.0,
		"wind": 0.0,
	}

	for item in payload or []:
		if not isinstance(item, dict):
			continue
		name = (
			str(item.get("name", ""))
			.strip()
			.replace(" ", "_")
			.replace("-", "_")
			.lower()
		)
		mapped = name_map.get(name)
		if not mapped:
			continue
		model_key, calc_key = mapped
		if model_key:
			defaults[model_key] = _safe_float(item.get("value"), defaults[model_key])
		if calc_key:
			percentage_mapping[calc_key] = _safe_float(item.get("value"), percentage_mapping[calc_key])
			ef_mapping[calc_key] = _safe_float(item.get("ef"), ef_mapping[calc_key])

	grid_component_keys = [
		"biomass",
		"coal",
		"hydroelectric",
		"natural_gas",
		"nuclear",
		"oil",
		"solar",
		"wind",
	]
	grid_weighted_ef = 0.0
	for key in grid_component_keys:
		percentage = percentage_mapping.get(key, 0.0)
		ef_value = ef_mapping.get(key, 0.0)
		contribution = (percentage / 100.0) * ef_value
		grid_weighted_ef += contribution

	ef_mapping["grid"] = grid_weighted_ef

	return defaults, ef_mapping


def _serialize_emission_results(results: EmissionResults) -> Dict[str, float]:
	return {
		"water_emission": results.water_emission,
		"electricity_emission": results.electricity_emission,
		"thermal_emission": results.thermal_emission,
		"embodied_solid_oxide": results.embodied_solid_oxide,
		"embodied_re": results.embodied_re,
		"total_emission_per_kg": results.total_emission_per_kg,
		"total_annual_emission": results.total_annual_emission,
		"scope1": results.scope1,
		"scope2": results.scope2,
		"scope3": results.scope3,
	}


class SolidOxideSimulationAPIView(APIView):
	permission_classes = [IsAuthenticated]

	@transaction.atomic
	def post(self, request):
		try:
			# Log incoming data
			print("Received Solid Oxide simulation data:")
			print(json.dumps(request.data, indent=2))
			
			payload = request.data

			solid_input_raw = payload.get("SolidOxide_input") or payload.get("solidoxide_input")
			if not isinstance(solid_input_raw, dict):
				raise ValidationError({"SolidOxide_input": "Solid Oxide input payload is required."})

			energy_source_mix_raw = payload.get("energySourceMix", [])
			energy_grid_mix_raw = payload.get("EnergyGridMix", [])
			if not energy_source_mix_raw or not energy_grid_mix_raw:
				raise ValidationError(
					{
						"energySourceMix": "Energy Source Mix is required.",
						"EnergyGridMix": "Energy Grid Mix is required.",
					}
				)

			method = request.data.get("method")
			if not method:
				raise ValidationError({"method": "Production method is required."})

			try:
				# Lazy import to avoid circular reference and keep dependencies localized.
				from accounts.models import ProductionMethod  # pylint: disable=import-outside-toplevel

				production_method = ProductionMethod.objects.get(pk=method)
			except ProductionMethod.DoesNotExist as exc:
				raise ValidationError({"method": "Invalid production method."}) from exc

			simulation_number = _next_simulation_number(request.user)
			simulation = Simulation.objects.create(
				user=request.user,
				method=production_method,
				simulation_number=simulation_number,
				name=payload.get("name", ""),
			)
			print("Data saved successfully:", simulation)

			input_defaults = {
				"operating_days": _safe_float(
					solid_input_raw.get("operating_days") or solid_input_raw.get("operatingDays"),
					0.0,
				),
				"plant_capacity": _safe_float(solid_input_raw.get("plant_capacity"), 0.0),
				"oxygen_production": _safe_float(solid_input_raw.get("oxygen_production"), 0.0),
				"hydrogen_production": _safe_float(solid_input_raw.get("hydrogen_production"), 0.0),
				"water_consumption": _safe_float(solid_input_raw.get("water_consumption"), 0.0),
				"electricity_consumption": _safe_float(solid_input_raw.get("electricity_consumption"), 0.0),
				"thermal_consumption": _safe_float(solid_input_raw.get("thermal_consumption"), 0.0),
				"embodied_emission": _safe_float(solid_input_raw.get("embodied_emission"), 0.0),
				"fugitive_emission": _safe_float(solid_input_raw.get("fugitive_emission"), 0.0),
			}
			input_obj, _ = SolidOxideInput.objects.update_or_create(
				simulation=simulation,
				defaults=input_defaults,
			)

			water_source_defaults = {
				"water_source": solid_input_raw.get("water_source", "Surface Water"),
				"water_source_emission": _safe_float(
					solid_input_raw.get("water_source_emission"), 0.0
				),
			}
			water_source_obj, _ = WaterSourceEmission.objects.update_or_create(
				simulation=simulation,
				defaults=water_source_defaults,
			)

			# Calculate heat source EF: use provided EF, or calculate based on type
			heat_source_type = solid_input_raw.get("heat_source_type", "Natural Gas")
			heat_source_value = _safe_float(solid_input_raw.get("heat_source_value"), 0.0)
			heat_source_emission_raw = solid_input_raw.get("heat_source_emission")
			
			# If EF not provided, calculate based on type
			if heat_source_emission_raw is None:
				if heat_source_type.lower() == "natural gas":
					heat_source_ef = 0.44
				elif heat_source_type.lower() == "electricity":
					heat_source_ef = 0.92
				else:
					heat_source_ef = 0.0
			else:
				heat_source_ef = _safe_float(heat_source_emission_raw, 0.0)
			
			heat_source_defaults = {
				"heat_source_type": heat_source_type,
				"heat_source_value": heat_source_value,
				"heat_source_emission": heat_source_ef,
			}
			heat_source_obj, _ = HeatSource.objects.update_or_create(
				simulation=simulation,
				defaults=heat_source_defaults,
			)

			source_mix_defaults, source_mix_ef_values = _normalize_energy_source_mix(energy_source_mix_raw)
			energy_source_mix_obj, _ = EnergySourceMix.objects.update_or_create(
				simulation=simulation,
				defaults=source_mix_defaults,
			)

			grid_mix_defaults, grid_ef_values = _normalize_energy_grid_mix(energy_grid_mix_raw)
			EnergyGridMix.objects.update_or_create(
				simulation=simulation,
				defaults=grid_mix_defaults,
			)

			grid_for_calculation = SimpleNamespace(**grid_ef_values)
			source_mix_ef_for_calculation = SimpleNamespace(**source_mix_ef_values)

			# ---------- Perform calculations ----------
			emission_payload = calculate_emission_results(
				input_obj,
				energy_source_mix_obj,
				grid_for_calculation,
				water_source_obj,
				heat_source_obj,
				source_mix_ef_for_calculation,
			)

			emission_obj, _ = EmissionResults.objects.update_or_create(
				simulation=simulation,
				defaults={
					"user": request.user,
					"method": production_method,
					**emission_payload,
				},
			)

			# Get results after calculation
			response_data = {
				"simulation_id": simulation.id,
				"simulation_number": simulation.simulation_number,
				"simulation_name": simulation.name,
				"emission_results": _serialize_emission_results(emission_obj),
			}
			
			print("Final response data:")
			print(json.dumps(response_data, indent=2))
			
			return Response(response_data, status=status.HTTP_201_CREATED)

		except ValidationError as ve:
			print("Validation error:", ve.detail)
			return Response({"errors": ve.detail}, status=status.HTTP_400_BAD_REQUEST)

		except Exception as e:
			print("Unexpected error:", str(e))
			import traceback
			traceback.print_exc()
			return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SimulationListAPIView(APIView):
	permission_classes = [IsAuthenticated]

	def get(self, request):
		simulations = (
			Simulation.objects.filter(user=request.user)
			.select_related("method")
			.order_by("-created_at")
		)
		serializer = SimulationSerializer(simulations, many=True)
		data = serializer.data
		for idx, simulation in enumerate(simulations):
			try:
				results = simulation.emissionresults
				data[idx]["total_emission"] = results.total_emission_per_kg
			except EmissionResults.DoesNotExist:
				data[idx]["total_emission"] = None
			data[idx]["name"] = simulation.name or data[idx].get("name")
			data[idx]["method"] = simulation.method.name
		return Response(data)


class SolidOxideResultsAPIView(APIView):
	permission_classes = [IsAuthenticated]

	def get(self, request, simulation_id: int):
		try:
			simulation = Simulation.objects.select_related("method").get(
				id=simulation_id, user=request.user
			)
		except Simulation.DoesNotExist:
			return Response(
				{"error": "Simulation not found or not accessible."},
				status=status.HTTP_404_NOT_FOUND,
			)

		try:
			emission_results = simulation.emissionresults
		except EmissionResults.DoesNotExist:
			return Response(
				{"error": "Emission results are not available yet."},
				status=status.HTTP_404_NOT_FOUND,
			)

		solid_input = simulation.solidoxideinput_set.first()
		input_snapshot = {}
		if solid_input:
			input_snapshot = {
				"operating_days": solid_input.operating_days,
				"plant_capacity": solid_input.plant_capacity,
				"water_consumption": solid_input.water_consumption,
				"electricity_consumption": solid_input.electricity_consumption,
				"thermal_consumption": solid_input.thermal_consumption,
				"embodied_emission": solid_input.embodied_emission,
			}

		energy_source_mix = getattr(simulation, "energy_source_mix", None)
		energy_source_snapshot = {}
		if energy_source_mix:
			energy_source_snapshot = {
				"grid": energy_source_mix.grid,
				"biomass": energy_source_mix.biomass,
				"coal": energy_source_mix.coal,
				"hydroelectric": energy_source_mix.hydroelectric,
				"natural_gas": energy_source_mix.natural_gas,
				"nuclear": energy_source_mix.nuclear,
				"oil": energy_source_mix.oil,
				"solar": energy_source_mix.solar,
				"wind": energy_source_mix.wind,
			}

		response_payload = {
			"simulation_id": simulation.id,
			"simulation_number": simulation.simulation_number,
			"simulation_name": simulation.name,
			"methodology": simulation.method.name,
			"hydrogen_purity": 99.9,
			"total_emissions": emission_results.total_emission_per_kg,
			"input_data": input_snapshot,
			"energy_source_mix": energy_source_snapshot,
			"emission_results": _serialize_emission_results(emission_results),
		}

		return Response(response_payload)


class SolidOxideInputAPIView(APIView):
	permission_classes = [IsAuthenticated]

	def get(self, request, simulation_id: int):
		try:
			simulation = Simulation.objects.get(id=simulation_id, user=request.user)
		except Simulation.DoesNotExist:
			return Response(
				{"error": "Simulation not found or not accessible."},
				status=status.HTTP_404_NOT_FOUND,
			)

		input_data = get_solid_oxide_simulation_input_data(simulation)
		if not input_data:
			return Response(
				{"error": "Input data not found for this simulation."},
				status=status.HTTP_404_NOT_FOUND,
			)
		return Response(input_data)


class SolidOxideOverviewAPIView(APIView):
	permission_classes = [IsAuthenticated]

	def get(self, request):
		aggregates = EmissionResults.objects.filter(user=request.user).aggregate(
			total_ghg=Avg("total_annual_emission"),
			carbon_intensity=Avg("total_emission_per_kg"),
			water=Avg("water_emission"),
			electricity=Avg("electricity_emission"),
			thermal=Avg("thermal_emission"),
			embodied_solid_oxide=Avg("embodied_solid_oxide"),
			embodied_re=Avg("embodied_re"),
			scope1=Avg("scope1"),
			scope2=Avg("scope2"),
			scope3=Avg("scope3"),
		)

		if not any(value is not None for value in aggregates.values()):
			return Response(
				{"message": "No simulations available yet."},
				status=status.HTTP_200_OK,
			)

		def _round(value, digits=2):
			if value is None:
				return 0
			if isinstance(value, Decimal):
				return float(round(value, digits))
			try:
				return round(float(value), digits)
			except (TypeError, ValueError):
				return 0

		overview = {
			"total_ghg_emissions": _round(aggregates["total_ghg"]),
			"carbon_intensity": _round(aggregates["carbon_intensity"]),
			"source_emissions": {
				"water": _round(aggregates["water"]),
				"electricity": _round(aggregates["electricity"]),
				"thermal": _round(aggregates["thermal"]),
				"embodied_solid_oxide": _round(aggregates["embodied_solid_oxide"]),
				"embodied_re": _round(aggregates["embodied_re"]),
			},
			"scope_emissions": {
				"scope1": _round(aggregates["scope1"]),
				"scope2": _round(aggregates["scope2"]),
				"scope3": _round(aggregates["scope3"]),
			},
		}

		return Response({"overview": overview})
