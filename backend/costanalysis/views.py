from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import (
    Simulation, General, PlantPerformance, Tariffs, WaterSystem,
    StorageDispensing, Site, DirectCAPEX, IndirectOwner,
    FixedOPEX, Result
)
from django.db.models import Sum, Avg
from decimal import Decimal
from .serializers import (
    SimulationCreateSerializer, SimulationSerializer, GeneralSerializer, PlantPerformanceSerializer,
    TariffsSerializer, WaterSystemSerializer, StorageDispensingSerializer,
    SiteSerializer, DirectCAPEXSerializer, IndirectOwnerSerializer,
    FixedOPEXSerializer
)
from .calculations import save_cost_results
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.conf import settings
import json
import traceback
import logging

# Create your views here.
logger = logging.getLogger(__name__)

def safe_value(item, key="value", default=0):
    """Safely extract nested values, even if item is float/int instead of dict."""
    if isinstance(item, dict):
        return item.get(key, default)
    return item if item is not None else default

class CostAnalysisView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, simulation_id=None):
        try:
            if simulation_id:
                simulation = Simulation.objects.get(id=simulation_id, user=request.user)
                serializer = SimulationSerializer(simulation)
                return Response(serializer.data, status=status.HTTP_200_OK)
            else:
                simulations = Simulation.objects.filter(user=request.user)
                serializer = SimulationSerializer(simulations, many=True)
                return Response(serializer.data, status=status.HTTP_200_OK)
        except Simulation.DoesNotExist:
            return Response({"error": "Simulation not found."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Error fetching simulations: {str(e)}")
            return Response({"error": "An error occurred while fetching simulations."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def post(self, request):
        print("CostAnalysis Data received:")
        print(json.dumps(request.data, indent=2))
        serializer = SimulationCreateSerializer(data=request.data, context={'request': request})
        try:
            # Validate without raising so we can log the errors for debugging
            if not serializer.is_valid():
                logger.error(f"CostAnalysis validation errors: {serializer.errors}")
                
                error_details = json.dumps(serializer.errors, indent=2, default=str)
                print("CostAnalysis Validation Error:")
                print(error_details)
                print(serializer.errors)
                return Response({"error": serializer.errors}, status=status.HTTP_400_BAD_REQUEST)
            simulation = serializer.save()
            print("CostAnalysis Data saved successfully.")

            # Run cost analysis calculations using JSON-based formulas
            try:
                # Prepare cost input data from the request
                cost_input = {
                    'land_cost_per_acre': request.data.get('landCost', 0),
                    'land_area': request.data.get('landArea', 0),
                    'civil_site_development': request.data.get('civilDevelopment', 0),
                    'pem_electrolyzer_package_1mw': request.data.get('pemElectrolyzer', 0),
                    'rectifier_dc_power_system': request.data.get('rectifierSystem', 0),
                    'transformer_switchgear': request.data.get('transformerSwitchgear', 0),
                    'balance_of_plant': 0,  # Not in form
                    'water_electrical_balance_of_plant': 0,  # Not in form
                    'compressor_system_delivery_pressure': request.data.get('compressorSystem', 0),
                    'ro_plant_200lh': request.data.get('roPlant', 0),
                    'ug_ro_water_tank_225000l': request.data.get('ugRoTank', 0),
                    'railway_siding_works': request.data.get('railwaySiding', 0),
                    'dispensing_stations_2units': request.data.get('dispensingStationsCost', 0),
                    'type3_cylinder_unit_cost': request.data.get('type3CylinderCost', 0),
                    'type4_cylinder_unit_cost': request.data.get('type4CylinderCost', 0),
                    'type3_cylinders': request.data.get('type3Cylinders', 0),
                    'type4_cylinders': request.data.get('type4Cylinders', 0),
                    'cooling_system_ethylene_glycol': request.data.get('coolingSystem', 0),
                    'piping_valves_instruments': request.data.get('pipingValves', 0),
                    'c_and_i_scada_analyzers': request.data.get('scadaAnalyzers', 0),
                    'safety_systems_detectors_esd_vent_stack': request.data.get('safetySystems', 0),
                    'electrical_interconnects_cabling': request.data.get('electricalCabling', 0),
                    'buildings_enclosures': request.data.get('buildings', 0),
                    'engineering_pm_percent_direct': request.data.get('engineeringPM', 0),
                    'installation_commissioning_percent_direct': request.data.get('installationCommissioning', 0),
                    'freight_logistics_percent_direct': request.data.get('freightLogistics', 0),
                    'contingency_percent_direct': request.data.get('contingency', 0),
                    'permits_environmental': request.data.get('permits', 0),
                    'insurance_during_construction': request.data.get('insuranceConstruction', 0),
                    'financing_idc_percent_direct': request.data.get('financingIDC', 0),
                    'operations_staff_heads': request.data.get('operationsStaff', 0),
                    'avg_salary_per_head': request.data.get('avgSalary', 0),
                    'routine_maintenance_percent_direct_yr': request.data.get('routineMaintenance', 0),
                    'insurance_property_taxes_percent_total_capex_yr': request.data.get('insuranceTaxes', 0),
                    'stack_replacement_cost_percent_electrolyzer_pkg': request.data.get('stackReplacementCost', 0),
                    'stack_replacement_interval_years': request.data.get('stackReplacementInterval', 0),
                    'specific_electricity_compression_and_aux': request.data.get('electricityCompression', 0),
                    'specific_electricity_electrolysis': request.data.get('electricityElectrolysis', 0),
                    'Electricity_Tariff': request.data.get('electricityTariff', 0),
                    'water_tariff': request.data.get('waterTariff', 0),
                    'wastewater_tariff': request.data.get('wastewaterTariff', 0),
                    'consumables_and_chemicals': request.data.get('consumablesChemicals', 0),
                    'capacity_factor': request.data.get('capacityFactor', 0),
                    'discount_rate': request.data.get('discountRate', 0),
                    'asset_life': request.data.get('assetLife', 0),
                    'electrolyzer_nameplate_power': request.data.get('electrolyzerPower', 0),
                    'target_capacity_override': request.data.get('targetCapacityOverride', 0),
                    'currency': request.data.get('currency', 'USD') if request.data.get('currency') and request.data.get('currency') != '0' else 'USD',
                }
                
                # Run calculations and save results
                success = save_cost_results(simulation, cost_input)
                if not success:
                    logger.error("Failed to calculate cost analysis results")
                    return Response({"error": "Failed to calculate cost analysis results"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                    
            except Exception as e:
                logger.error(f"Error in cost analysis calculations: {str(e)}")
                return Response({"error": f"Error in cost analysis calculations: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            results_data = self.get_results_data(simulation)

            response_data = {
                "simulation_id": simulation.id,
                "simulation_number": simulation.simulation_number,
                "simulation_type": simulation.simulation_type,
                "name": simulation.name,
                "results": results_data
            }

            print("CostAnalysis Response Data:")    
            print(json.dumps(response_data, indent=2))
            return Response(response_data, status=status.HTTP_201_CREATED)
        
        except ValidationError as ve:
            print("CostAnalysis Validation Error:")
            return Response({"error": ve.detail}, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            logger.error(f"Error creating simulation: {str(e)}")
            return Response({"error": "An error occurred while creating the simulation."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        

    def get_results_data(self, simulation):
        "Helper to fetch results data for a simulation"
        results_data = {}

        try:
            results = Result.objects.get(simulation=simulation)
            results_data = {
                'applied_capacity': results.applied_capacity,
                'annual_hydrogen': results.annual_hydrogen,
                'total_capex': results.total_capex,
                'annualized_capex': results.annualized_capex,
                'fixed_opex': results.fixed_opex,
                'variable_cost': results.variable_cost,
                'lcoh': results.lcoh,
                'capital_recovery_factor': results.capital_recovery_factor,
                'currency': results.currency,
            }
        except Result.DoesNotExist:
            return None
        
        return results_data


class CostAnalysisResultsView(APIView):
    """API view to retrieve CostAnalysis simulation results"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, simulation_id):
        try:
            simulation = Simulation.objects.get(id=simulation_id, user=request.user)
            
            # Get results data
            results_data = CostAnalysisView().get_results_data(simulation)
            
            response_data = {
                "simulation_id": simulation.id,
                "simulation_number": simulation.simulation_number,
                "simulation_type": simulation.simulation_type,
                "name": simulation.name,
                "created_at": simulation.created_at,
                "results": results_data
            }
            
            return Response(response_data, status=status.HTTP_200_OK)
            
        except Simulation.DoesNotExist:
            return Response({"error": "Simulation not found"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class CostAnalysisOverviewView(APIView):
    """Overview endpoint returning KPI-style summary for the latest Cost Analysis simulation."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # Use the most recent simulation for the overview
            simulation = (
                Simulation.objects
                .filter(user=request.user)
                .order_by('-created_at')
                .first()
            )

            if not simulation:
                return Response({
                    "overview": None,
                    "message": "No Cost Analysis simulations found for the user."
                }, status=status.HTTP_200_OK)

            results = CostAnalysisView().get_results_data(simulation)

            if not results:
                return Response({
                    "overview": None,
                    "message": "No results found for the latest Cost Analysis simulation."
                }, status=status.HTTP_200_OK)

            # Extract values with safe defaults
            total_capex = float(results.get('total_capex') or 0)
            annualized_capex = float(results.get('annualized_capex') or 0)
            fixed_opex = float(results.get('fixed_opex') or 0)
            variable_cost = float(results.get('variable_cost') or 0)
            annual_h2 = float(results.get('annual_hydrogen') or 0)
            lcoh = float(results.get('lcoh') or 0)
            currency = results.get('currency', 'USD')

            # Derived KPIs (assumptions documented):
            # - CAPEX per Capacity: annualized CAPEX normalized by annual hydrogen output
            capex_per_capacity = (annualized_capex / annual_h2) if annual_h2 > 0 else None
            # - OPEX per kg H2: (fixed + variable) normalized by annual hydrogen output
            opex_per_kg = ((fixed_opex + variable_cost) / annual_h2) if annual_h2 > 0 else None
            # - Payback Period: simplified ratio of total CAPEX to annualized CAPEX to provide a rough years estimate
            payback_period_years = (total_capex / annualized_capex) if annualized_capex > 0 else None
            # - Net Present Value: not computable without project cash flows; returning None for now
            npv = None
            # - By Product Credit: not modeled yet; returning 0 by default
            by_product_credit = 0.0

            def fmt(v, decimals=2):
                return round(v, decimals) if isinstance(v, (int, float)) and v is not None else None

            overview = {
                "simulation": {
                    "id": simulation.id,
                    "simulation_number": simulation.simulation_number,
                    "name": simulation.name,
                    "simulation_type": simulation.simulation_type,
                    "created_at": simulation.created_at,
                    "currency": currency,
                },
                "kpis": [
                    {
                        "key": "lcoh",
                        "name": "Levelized Cost of Hydrogen (LCOH)",
                        "description": "Average cost of producing one kilogram of hydrogen over the entire plant’s operational life.",
                        "unit": f"{currency}/kg H2",
                        "value": fmt(lcoh),
                    },
                    {
                        "key": "capex_per_capacity",
                        "name": "CAPEX per Capacity",
                        "description": "Initial investment cost for plant, normalized by annual capacity.",
                        "unit": f"{currency}/kg H2/year",
                        "value": fmt(capex_per_capacity),
                    },
                    {
                        "key": "opex_per_kg",
                        "name": "OPEX per kg H2",
                        "description": "Recurring costs like maintenance, electricity, water, catalyst replacement.",
                        "unit": f"{currency}/kg H2",
                        "value": fmt(opex_per_kg),
                    },
                    {
                        "key": "payback_period",
                        "name": "Payback Period",
                        "description": "Time required for cumulative cash inflows to recover the initial investment (simplified).",
                        "unit": "Years",
                        "value": fmt(payback_period_years),
                    },
                    {
                        "key": "npv",
                        "name": "Net Present Value",
                        "description": "Present value of all future cash inflows minus present value of all costs, discounted over project lifetime.",
                        "unit": currency,
                        "value": npv,
                    },
                    {
                        "key": "by_product_credit",
                        "name": "By Product Credit",
                        "description": "Reduction in hydrogen production cost from sale of valuable by-products (e.g., oxygen, biochar, steam).",
                        "unit": f"{currency}/kg H2",
                        "value": fmt(by_product_credit),
                    },
                ]
            }

            return Response({"overview": overview}, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception("Failed to build Cost Analysis overview")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
