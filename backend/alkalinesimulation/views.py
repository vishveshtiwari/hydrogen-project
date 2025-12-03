from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import Simulation, EmissionResults
from django.db.models import Sum, Avg
from decimal import Decimal
from .serializers import AlkalineSimulationSerializer
from .calculations import save_simulation_results
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.conf import settings
from .utils import get_alkaline_simulation_input_data
import json
import traceback
import logging

logger = logging.getLogger(__name__)

def safe_value(item, key="value", default=0):
    """Safely extract nested values, even if item is float/int instead of dict."""
    if isinstance(item, dict):
        return item.get(key, default)
    return item if item is not None else default

class AlkalineSimulationAPIView(APIView):
    def post(self, request):
        # Log incoming data
        print("Received data from frontend:\n", json.dumps(request.data, indent=2))

        serializer = AlkalineSimulationSerializer(data=request.data, context={"request": request})
        try:
            serializer.is_valid(raise_exception=True)
            simulation = serializer.save()
            print("Data saved successfully:", simulation)

            # ---------- Extract Alkaline input ----------
            alkaline_input_raw = request.data.get("alkaline_input", {})
            alkaline_input = {
                "electricityConsumption": safe_value(alkaline_input_raw.get("electricity_consumption")),
                "operatingDays": safe_value(alkaline_input_raw.get("operating_days")),
                "waterConsumption": safe_value(alkaline_input_raw.get("water_consumption")),
                "embodiedEmission": safe_value(alkaline_input_raw.get("embodied_emission")),
                "plantCapacity": safe_value(alkaline_input_raw.get("plant_capacity")),
                "oxygenProduction": safe_value(alkaline_input_raw.get("oxygen_production")),
                "hydrogenProduction": safe_value(alkaline_input_raw.get("hydrogen_production")),
                "fugitiveEmission": safe_value(alkaline_input_raw.get("fugitive_emission")),
                "selectedWaterSource": alkaline_input_raw.get("water_source", ""),
                "waterSourceEmission": safe_value(alkaline_input_raw.get("water_source_emission"))
            }

            # ---------- Energy Source Mix ----------
            energy_source_mix = {}
            for item in request.data.get("energySourceMix", []):
                name = item.get("name")
                percentage = safe_value(item.get("percentage"))
                if name:
                    energy_source_mix[name.lower()] = percentage  # normalize to lowercase if your backend expects it

            # ---------- Energy Mix ----------
            # ghci_energy_mix = {}
            # for item in request.data.get("ghciEnergyMix", []):
            #     name = item.get("name")
            #     ef = safe_value(item.get("ef"))
            #     if name:
            #         ghci_energy_mix[name] = ef

            # # ---------- Non-RE fuels ----------
            # ghci_non_re = {}
            # ghci_non_re_raw = request.data.get("ghci_non_re")
            # if ghci_non_re_raw and isinstance(ghci_non_re_raw, dict):
            #     fuel = ghci_non_re_raw.get("fuel")
            #     if fuel:
            #         ghci_non_re[fuel] = {
            #             "value": safe_value(ghci_non_re_raw.get("value")),
            #             "ef": safe_value(ghci_non_re_raw.get("ef"))
            #         }

            # ---------- Source detailing ----------
            energy_grid_mix = {}
            for item in request.data.get("EnergyGridMix", []):
                name = item.get("name")
                if name:
                    energy_grid_mix[name] = {
                        "value": safe_value(item.get("value")),
                        "ef": safe_value(item.get("ef"))
                    }

            # ---------- Validation ----------
            required_sections = [alkaline_input]
            if any(not section for section in required_sections):
                raise ValidationError("Missing mandatory alkaline input or GHG parameters.")

            # Debug prints
            print("alkaline_input:", json.dumps(alkaline_input, indent=2))
            print("energy_source_mix:", json.dumps(energy_source_mix, indent=2))
            print("energy_grid_mix:", json.dumps(energy_grid_mix, indent=2))

            # ---------- Perform calculations ----------
            save_simulation_results(
                simulation,
                alkaline_input,
                energy_source_mix,
                energy_grid_mix,
            )

            # ---------- Fetch saved results ----------
            emission_results = simulation.alkaline_emissionresults

            results_data = {
                "simulation_id": simulation.id,
                "simulation_number": simulation.simulation_number,
                "emission_results": {
                    "electricity": emission_results.electricity,
                    "fugitive_emission": emission_results.fugitive_emission,
                    "water_source": emission_results.water_source,
                    "embodied_alkaline": emission_results.embodied_alkaline,
                    "embodied_re": emission_results.embodied_re,
                    "total_emission_per_kg": emission_results.total_emission_per_kg,
                    "scope1": emission_results.scope1,
                    "scope2": emission_results.scope2,
                    "scope3": emission_results.scope3,
                    "total_annual_emission": emission_results.total_annual_emission
                }}
            print("Final results to return:", json.dumps(results_data, indent=2))

            return Response(results_data, status=status.HTTP_201_CREATED)

        except ValidationError as ve:
            print("Serializer validation error:", ve.detail)
            return Response({"errors": ve.detail}, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            print("Unexpected error:", str(e))
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SimulationListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        simulations = Simulation.objects.filter(user=user).order_by('-created_at')
        serializer = AlkalineSimulationSerializer(simulations, many=True)
        # Add simulation name to each result if not already present
        data = serializer.data
        for i, sim in enumerate(simulations):
            if 'name' not in data[i]:
                data[i]['name'] = sim.name
            
            # Add total emission from results
            try:
                results = EmissionResults.objects.get(simulation=sim)
                data[i]['total_emission'] = results.total_emission_per_kg
            except EmissionResults.DoesNotExist:
                data[i]['total_emission'] = None
        return Response(data)

class AlkalineSimulationResultsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, simulation_id):
        try:
            simulation = Simulation.objects.get(id=simulation_id, user=request.user)
            emission_results = simulation.alkaline_emissionresults
            
            # Get input data
            alkaline_input = simulation.alkalineinput_set.first()
            input_data = {}
            if alkaline_input:
                input_data = {
                    "electricity_usage": alkaline_input.electricity_consumption,
                    "water_usage": alkaline_input.water_consumption,
                    "embodied_emission": alkaline_input.embodied_emission,
                }
            
            # Get energy source mix data
            energy_source_mix = getattr(simulation, 'energy_source_mix', None)
            energy_source_mix_data = {}
            if energy_source_mix:
                energy_source_mix_data = {
                    "solar": energy_source_mix.solar,
                    "wind": energy_source_mix.wind,
                    "natural_gas": energy_source_mix.natural_gas,
                    "nuclear": energy_source_mix.nuclear,
                    "biomass": energy_source_mix.biomass,
                    "coal": energy_source_mix.coal,
                    "hydroelectric": energy_source_mix.hydroelectric,
                    "oil": energy_source_mix.oil,
                    "grid": energy_source_mix.grid
                }

            results_data = {
                "simulation_id": simulation.id,
                "simulation_number": simulation.simulation_number,
                "simulation_name": simulation.name,
                "methodology": "Alkaline",
                "hydrogen_purity": 99.9,  # Default value for Alkaline
                "total_emissions": emission_results.total_emission_per_kg,
                "lcoh": 0,  # Not available in current data structure
                "input_data": input_data,
                "energy_source_mix": energy_source_mix_data,
                "emission_results": {
                    "electricity": emission_results.electricity,
                    "fugitive_emission": emission_results.fugitive_emission,
                    "water_source": emission_results.water_source,
                    "embodied_alkaline": emission_results.embodied_alkaline,
                    "embodied_re": emission_results.embodied_re,
                    "total_emission_per_kg": emission_results.total_emission_per_kg,
                    "scope1": emission_results.scope1,
                    "scope2": emission_results.scope2,
                    "scope3": emission_results.scope3,
                    "total_annual_emission": emission_results.total_annual_emission
                },
                "ghci_results": {
                    "scope_1": emission_results.scope1,
                    "scope_2": emission_results.scope2,
                    "scope_3": emission_results.scope3,
                }
            }

            return Response(results_data, status=status.HTTP_200_OK)

        except Simulation.DoesNotExist:
            return Response(
                {"error": "Simulation not found or does not belong to this user."},
                status=status.HTTP_404_NOT_FOUND
            )

class AlkalineSimulationInputAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, simulation_id):
        try:
            simulation = Simulation.objects.get(id=simulation_id, user=request.user)
            
            # Use utility function to get input data
            input_data = get_alkaline_simulation_input_data(simulation)
            
            if not input_data:
                return Response(
                    {"error": "Input data not found for this simulation."},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            return Response(input_data, status=status.HTTP_200_OK)

        except Simulation.DoesNotExist:
            return Response(
                {"error": "Simulation not found or does not belong to this user."},
                status=status.HTTP_404_NOT_FOUND
            )

class AlkalineSimulationOverviewAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # Log the user making the request
            # logger.info(f"Overview request from user: {request.user.id}")
            
            # Check if EmissionResults model exists and has data for current user
            total_count = EmissionResults.objects.filter(user=request.user).count()
            # logger.info(f"Total EmissionResults records for user {request.user.id}: {total_count}")
            
            if total_count == 0:
                return Response(
                    {"message": "No simulations available yet."},
                    status=status.HTTP_200_OK
                )

            # First, let's check what fields actually exist in your model
            # Get a sample record to verify field names
            # sample_record = EmissionResults.objects.first()
            # if sample_record:
            #     logger.info(f"Sample record fields: {[field.name for field in sample_record._meta.fields]}")

            # Aggregate all relevant fields in a single query, filtered by current user
            # Note: Using averages for all metrics to show typical performance
            overview = EmissionResults.objects.filter(user=request.user).aggregate(
                total_ghg=Avg("total_annual_emission"),  # Average GHG emissions
                carbon_intensity=Avg("total_emission_per_kg"),
                electricity=Avg("electricity"),  # Average electricity emissions
                fugitive=Avg("fugitive_emission"),  # Average fugitive emissions
                water=Avg("water_source"),  # Average water emissions
                embodied_alkaline=Avg("embodied_alkaline"),  # Average embodied alkaline
                embodied_re=Avg("embodied_re"),  # Average embodied RE
                scope1=Avg("scope1"),
                scope2=Avg("scope2"),
                scope3=Avg("scope3"),
                water_consumption=Avg("water_source"),  # Average water consumption
            )

            # logger.info(f"Aggregation results: {overview}")

            # Helper function to safely convert and round values
            def safe_round(value, decimals=2):
                if value is None:
                    return 0
                # Handle Decimal objects
                if isinstance(value, Decimal):
                    return float(round(value, decimals))
                try:
                    return round(float(value), decimals)
                except (TypeError, ValueError):
                    logger.warning(f"Could not convert value to float: {value}")
                    return 0

            # Build response safely with rounding and default 0
            overview_data = {
                "total_ghg_emissions": safe_round(overview["total_ghg"]),
                "carbon_intensity": safe_round(overview["carbon_intensity"]),
                "source_emissions": {
                    "electricity": safe_round(overview["electricity"]),
                    "fugitive": safe_round(overview["fugitive"]),
                    "water": safe_round(overview["water"]),
                    "embodied_alkaline": safe_round(overview["embodied_alkaline"]),
                    "embodied_re": safe_round(overview["embodied_re"]),
                },
                "scope_emissions": {
                    "scope1": safe_round(overview["scope1"]),
                    "scope2": safe_round(overview["scope2"]),
                    "scope3": safe_round(overview["scope3"]),
                },
                "water_consumption": safe_round(overview["water_consumption"]),
            }

            # logger.info(f"Final overview data: {overview_data}")
            return Response({"overview": overview_data}, status=status.HTTP_200_OK)

        except Exception as e:
            # Log the full error details
            logger.error(f"Error in alkalineSimulationOverviewAPIView: {str(e)}", exc_info=True)
            
            # Return a more detailed error in development
            return Response(
                {
                    "error": "Internal server error occurred",
                    "details": str(e) if settings.DEBUG else None
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
