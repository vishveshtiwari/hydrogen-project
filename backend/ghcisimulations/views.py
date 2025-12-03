from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import (
    Simulation, WaterConsumption, ElectricityInput, EnergySupply,
    NonReCaptivePower, ThermalEnergy, PemResults, AlkalineResults, SolidOxideResults
)
from django.db.models import Sum, Avg
from decimal import Decimal
from .serializers import (
    SimulationSerializer, 
    SimulationCreateSerializer,
    PemResultsSerializer,
    AlkalineResultsSerializer,
    SolidOxideResultsSerializer
)
from .calculations import save_simulation_results
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.conf import settings
import json
import traceback

import logging

logger = logging.getLogger(__name__)

def safe_value(item, key="value", default=0):
    """Safely extract nested values, even if item is float/int instead of dict."""
    if isinstance(item, dict):
        return item.get(key, default)
    return item if item is not None else default

class GHCIElectrolysisAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Log incoming data
        print("Received GHCI simulation data:")
        print(json.dumps(request.data, indent=2))

        serializer = SimulationCreateSerializer(data=request.data, context={"request": request})
        try:
            serializer.is_valid(raise_exception=True)
            simulation = serializer.save(user=request.user)
            print("Data saved successfully:", simulation)

            # ---------- Extract GHCI input data from actual request structure ----------
            # Extract from the actual request data structure
            electricity_input_data = request.data.get("electricity_input", {})
            energy_supply_data = request.data.get("energy_supply", {})
            
            electricity_mode = energy_supply_data.get("electricity_mode", "total")
            meter_reading_value = safe_value(energy_supply_data.get("meter_reading"))
            total_electricity_consumption = safe_value(energy_supply_data.get("total_electricity_consumption"))

            if electricity_mode == "meter" and meter_reading_value:
                total_electricity_consumption = meter_reading_value
            elif not total_electricity_consumption:
                total_electricity_consumption = (
                    safe_value(energy_supply_data.get("renewable_energy")) +
                    safe_value(energy_supply_data.get("grid_electricity")) +
                    safe_value(energy_supply_data.get("non_re_captive_power"))
                )

            # ---------- Energy Grid Mix (create from electricity_input data) ----------
            energy_grid_mix = {
                "indian_grid": {
                    "value": 100,  # Default percentage
                    "ef": safe_value(electricity_input_data.get("indian_grid_ef"))
                },
                "non_re_captive": {
                    "value": 100,  # Default percentage  
                    "ef": safe_value(electricity_input_data.get("non_re_captive_power_ef"))
                }
            }

            # ---------- Perform calculations ----------
            save_simulation_results(
                simulation,
                energy_grid_mix,
            )
            
            # Get results after calculation
            results_data = self._get_results_data(simulation)
            
            # Return response with simulation data and results
            response_data = {
                "simulation_id": simulation.id,
                "simulation_number": simulation.simulation_number,
                "simulation_type": simulation.simulation_type,
                "name": simulation.name,
                "results": results_data
            }
            
            print("Final response data:")
            print(json.dumps(response_data, indent=2))
            
            return Response(response_data, status=status.HTTP_201_CREATED)

        except ValidationError as ve:
            print("Serializer validation error:", ve.detail)
            return Response({"errors": ve.detail}, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            print("Unexpected error:", str(e))
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _get_results_data(self, simulation):
        """Helper method to get results data based on simulation type"""
        results_data = {}
        
        if simulation.simulation_type == 'pem':
            try:
                results = PemResults.objects.get(simulation=simulation)
                results_data = {
                    "grid_emission": float(results.grid_emission),
                    "non_re_captive_power": float(results.non_re_captive_power),
                    "feed_stock_emission": float(results.feed_stock_emission),
                    "electricity_emission": float(results.electricity_emission),
                    "material_emission": float(results.material_emission),
                    "coproduct_emission": float(results.coproduct_emission),
                    "total_emission": float(results.total_emission),
                    "annual_emission": float(results.total_annual_emission)
                }
            except PemResults.DoesNotExist:
                print("No PEM results found after calculation")
                
        elif simulation.simulation_type == 'alkaline':
            try:
                results = AlkalineResults.objects.get(simulation=simulation)
                results_data = {
                    "grid_emission": float(results.grid_emission),
                    "non_re_captive_power": float(results.non_re_captive_power),
                    "feed_stock_emission": float(results.feed_stock_emission),
                    "electricity_emission": float(results.electricity_emission),
                    "steam_emission": float(results.steam_emission),
                    "material_emission": float(results.material_emission),
                    "coproduct_emission": float(results.coproduct_emission),
                    "total_emission": float(results.total_emission),
                    "annual_emission": float(results.total_annual_emission)
                }
            except AlkalineResults.DoesNotExist:
                print("No Alkaline results found after calculation")
                
        elif simulation.simulation_type == 'solid_oxide':
            try:
                results = SolidOxideResults.objects.get(simulation=simulation)
                results_data = {
                    "grid_emission": float(results.grid_emission),
                    "non_re_captive_power": float(results.non_re_captive_power),
                    "feed_stock_emission": float(results.feed_stock_emission),
                    "electricity_emission": float(results.electricity_emission),
                    "steam_emission": float(results.steam_emission),
                    "material_emission": float(results.material_emission),
                    "coproduct_emission": float(results.coproduct_emission),
                    "total_emission": float(results.total_emission),
                    "annual_emission": float(results.total_annual_emission),
                    "total_energy_output": float(results.total_energy_output) if results.total_energy_output is not None else 0.0,
                    "allocation_ratio": float(results.allocation_ratio) if results.allocation_ratio is not None else 0.0
                
                }
            except SolidOxideResults.DoesNotExist:
                print("No Solid Oxide results found after calculation")
        
        return results_data


class SimulationListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        simulations = (
            Simulation.objects
            .filter(user=request.user)
            .order_by('-created_at')
        )
        serializer = SimulationSerializer(simulations, many=True)
        # Add simulation name to each result if not already present
        data = serializer.data
        for i, sim in enumerate(simulations):
            if 'name' not in data[i]:
                data[i]['name'] = sim.name
            
            # Add total emission from results based on simulation type
            try:
                if sim.simulation_type == 'pem':
                    results = PemResults.objects.get(simulation=sim)
                    data[i]['total_emission'] = results.total_emission
                elif sim.simulation_type == 'alkaline':
                    results = AlkalineResults.objects.get(simulation=sim)
                    data[i]['total_emission'] = results.total_emission
                elif sim.simulation_type == 'solid_oxide':
                    results = SolidOxideResults.objects.get(simulation=sim)
                    data[i]['total_emission'] = results.total_emission
                else:
                    data[i]['total_emission'] = None
            except (PemResults.DoesNotExist, AlkalineResults.DoesNotExist, SolidOxideResults.DoesNotExist):
                data[i]['total_emission'] = None
        return Response(data)


class GHCIElectrolysisResultsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, simulation_id):
        try:
            simulation = Simulation.objects.get(id=simulation_id, user=request.user)
            
            # Get results based on simulation type
            if simulation.simulation_type == 'pem':
                try:
                    results = PemResults.objects.get(simulation=simulation)
                    serializer = PemResultsSerializer(results)
                    data = serializer.data
                    data['simulation_number'] = simulation.simulation_number
                    data['simulation_name'] = simulation.name
                    return Response(data)
                except PemResults.DoesNotExist:
                    return Response(
                        {"message": "No PEM results found for this simulation"},
                        status=status.HTTP_404_NOT_FOUND
                    )
            elif simulation.simulation_type == 'alkaline':
                try:
                    results = AlkalineResults.objects.get(simulation=simulation)
                    serializer = AlkalineResultsSerializer(results)
                    data = serializer.data
                    data['simulation_number'] = simulation.simulation_number
                    data['simulation_name'] = simulation.name
                    return Response(data)
                except AlkalineResults.DoesNotExist:
                    return Response(
                        {"message": "No Alkaline results found for this simulation"},
                        status=status.HTTP_404_NOT_FOUND
                    )
            elif simulation.simulation_type == 'solid_oxide':
                try:
                    results = SolidOxideResults.objects.get(simulation=simulation)
                    serializer = SolidOxideResultsSerializer(results)
                    data = serializer.data
                    data['simulation_number'] = simulation.simulation_number
                    data['simulation_name'] = simulation.name
                    return Response(data)
                except SolidOxideResults.DoesNotExist:
                    return Response(
                        {"message": "No Solid Oxide results found for this simulation"},
                        status=status.HTTP_404_NOT_FOUND
                    )
            else:
                return Response(
                    {"message": "Invalid simulation type"},
                    status=status.HTTP_400_BAD_REQUEST
                )

        except Simulation.DoesNotExist:
            return Response(
                {"error": "Simulation not found or does not belong to this user."},
                status=status.HTTP_404_NOT_FOUND
            )


class GHCIElectrolysisInputsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, simulation_id):
        """Retrieve the original input data for a simulation to allow editing/re-running"""
        try:
            simulation = Simulation.objects.get(id=simulation_id, user=request.user)
            
            # Get the original input data from the related models
            try:
                water_consumption = WaterConsumption.objects.get(simulation=simulation)
                electricity_input = ElectricityInput.objects.get(simulation=simulation)
                energy_supply = EnergySupply.objects.get(simulation=simulation)
                non_re_captive = NonReCaptivePower.objects.get(simulation=simulation)
                
                # Reconstruct the original input format
                input_data = {
                    "simulation_name": simulation.name,
                    "simulation_type": simulation.simulation_type,
                    "start_date": simulation.start_date.strftime("%Y-%m-%d"),
                    "end_date": simulation.end_date.strftime("%Y-%m-%d"),
                    "operating_days": simulation.calculate_operating_days(),
                    "hydrogen_production": simulation.hydrogen_production,
                    "water_consumption": {
                        "water_type": water_consumption.water_type,
                        "water_type_emission_factor": float(water_consumption.water_type_emission_factor),
                        "water_treatment_material_ef": float(water_consumption.water_treatment_material_ef),
                        "electrolyzer_raw_water_consumption": float(water_consumption.electrolyzer_raw_water_consumption),
                        "cooling_raw_water_consumption": float(water_consumption.cooling_raw_water_consumption),
                        "total_water_consumption": float(water_consumption.total_water_consumption)
                    },
                    "electricity_input": {
                        "water_treatment_electricity": float(electricity_input.water_treatment_electricity),
                        "electrolyzer_electricity": float(electricity_input.electrolyzer_electricity),
                        "drying_purification_electricity": float(electricity_input.drying_purification_electricity),
                        "compression_electricity": float(electricity_input.compression_electricity),
                        "indian_grid_ef": float(electricity_input.indian_grid_ef),
                        "non_re_captive_power_ef": float(electricity_input.non_re_captive_power_ef),
                        "td_losses": float(electricity_input.td_losses)
                    },
                    "energy_supply": {
                        "total_electricity_consumption": float(energy_supply.total_electricity_consumption),
                        "renewable_energy": float(energy_supply.renewable_energy),
                        "grid_electricity": float(energy_supply.grid_electricity),
                        "non_re_captive_power": float(energy_supply.non_re_captive_power)
                    },
                    "non_re_captive_power": {
                        "grid_connected": non_re_captive.grid_connected,
                        "fuel_type": non_re_captive.fuel_type,
                        "fuel_quantity": float(non_re_captive.fuel_quantity)
                    }
                }
                
                return Response(input_data)
                
            except (WaterConsumption.DoesNotExist, ElectricityInput.DoesNotExist, 
                    EnergySupply.DoesNotExist, NonReCaptivePower.DoesNotExist):
                return Response(
                    {"message": "Input data not found for this simulation"},
                    status=status.HTTP_404_NOT_FOUND
                )
                
        except Simulation.DoesNotExist:
            return Response(
                {"error": "Simulation not found or does not belong to this user."},
                status=status.HTTP_404_NOT_FOUND
            )


class GHCIOverviewAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def safe_round(self, value, decimals=2):
        """Safely convert and round values"""
        if value is None:
            return 0
        if isinstance(value, Decimal):
            return float(round(value, decimals))
        try:
            return round(float(value), decimals)
        except (TypeError, ValueError):
            logger.warning(f"Could not convert value to float: {value}")
            return 0

    def get_empty_data_dict(self):
        """Create an empty data dictionary for a simulation type"""
        return {
            "simulations": [], 
            "total_ghg": 0, 
            "total_carbon_intensity": 0, 
            "total_electricity": 0, 
            "total_embodied": 0, 
            "total_scope1": 0, 
            "total_scope2": 0, 
            "total_scope3": 0, 
            "count": 0
        }

    def process_simulation_results(self, simulation, results, data):
        """Process results for a single simulation and update data dict"""
        data["simulations"].append(simulation)
        data["total_ghg"] += float(results.total_annual_emission or 0)
        data["total_carbon_intensity"] += float(results.total_emission or 0)
        data["total_electricity"] += float(results.electricity_emission or 0)
        data["total_embodied"] += float(results.material_emission or 0)
        data["total_scope1"] += float(results.grid_emission or 0)
        data["total_scope2"] += float(results.electricity_emission or 0)
        data["total_scope3"] += float(results.material_emission or 0)
        data["count"] += 1

    def calculate_ghci_kpis(self, avg_carbon_intensity):
        """Calculate GHCI-specific KPIs"""
        conventional_carbon_intensity = 9.5
        carbon_intensity_reduction = max(0, ((conventional_carbon_intensity - avg_carbon_intensity) / conventional_carbon_intensity) * 100)
        renewable_energy_utilization = 85.0
        energy_conversion_efficiency = 70.0
        water_efficiency = 9.0
        
        env_score = min(100, max(0, 
            (carbon_intensity_reduction * 0.4) + 
            (renewable_energy_utilization * 0.3) + 
            (energy_conversion_efficiency * 0.2) + 
            (10 if water_efficiency < 10 else 0)
        ))
        
        return {
            "hydrogen_production_efficiency": self.safe_round(0.5),
            "carbon_intensity_reduction": self.safe_round(carbon_intensity_reduction),
            "renewable_energy_utilization": self.safe_round(renewable_energy_utilization),
            "water_efficiency": self.safe_round(water_efficiency),
            "energy_conversion_efficiency": self.safe_round(energy_conversion_efficiency),
            "environmental_impact_score": self.safe_round(env_score),
        }

    def build_overview_data(self, data, sim_type):
        """Build overview data for a simulation type"""
        if data["count"] == 0:
            return None
        
        avg_carbon_intensity = data["total_carbon_intensity"] / data["count"]
        avg_scope1 = data["total_scope1"] / data["count"]
        avg_scope2 = data["total_scope2"] / data["count"]
        avg_scope3 = data["total_scope3"] / data["count"]
        
        return {
            "total_ghg_emissions": self.safe_round(data["total_ghg"] / data["count"]),
            "carbon_intensity": self.safe_round(avg_carbon_intensity),
            "source_emissions": {
                "electricity": self.safe_round(data["total_electricity"] / data["count"]),
                "fugitive": 0,
                "water": 0,
                f"embodied_{sim_type}": self.safe_round(data["total_embodied"] / data["count"]),
            },
            "scope_emissions": {
                "scope1": self.safe_round(avg_scope1),
                "scope2": self.safe_round(avg_scope2),
                "scope3": self.safe_round(avg_scope3),
            },
            "water_consumption": self.safe_round(9.0),
            "simulation_count": data["count"],
            "ghci_kpis": self.calculate_ghci_kpis(avg_carbon_intensity)
        }

    def get(self, request):
        try:
            simulations = Simulation.objects.filter(user=request.user)
            
            if not simulations.exists():
                return Response(
                    {"message": "No GHCI simulations available yet."},
                    status=status.HTTP_200_OK
                )

            # Separate data by simulation type
            pem_data = self.get_empty_data_dict()
            alkaline_data = self.get_empty_data_dict()
            solid_oxide_data = self.get_empty_data_dict()

            # Process each simulation type
            for simulation in simulations:
                try:
                    if simulation.simulation_type == 'pem':
                        results = PemResults.objects.get(simulation=simulation)
                        self.process_simulation_results(simulation, results, pem_data)
                    elif simulation.simulation_type == 'alkaline':
                        results = AlkalineResults.objects.get(simulation=simulation)
                        self.process_simulation_results(simulation, results, alkaline_data)
                    elif simulation.simulation_type == 'solid_oxide':
                        results = SolidOxideResults.objects.get(simulation=simulation)
                        self.process_simulation_results(simulation, results, solid_oxide_data)
                except (PemResults.DoesNotExist, AlkalineResults.DoesNotExist, SolidOxideResults.DoesNotExist):
                    logger.warning(f"No results found for simulation {simulation.id}")
                    continue

            # Build response with separate data for each type
            overview_data = {
                "pem": self.build_overview_data(pem_data, "pem"),
                "alkaline": self.build_overview_data(alkaline_data, "alkaline"),
                "solid_oxide": self.build_overview_data(solid_oxide_data, "solid_oxide"),
            }

            return Response({"overview": overview_data}, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error in GHCI overview: {str(e)}")
            return Response(
                {"error": f"Failed to fetch GHCI overview: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
