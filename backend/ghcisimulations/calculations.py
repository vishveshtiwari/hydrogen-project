import json
import os
import logging
from .models import (
    Simulation, WaterConsumption, ElectricityInput, EnergySupply,
    NonReCaptivePower, ThermalEnergy, PemResults, AlkalineResults, SolidOxideResults
)

logger = logging.getLogger(__name__)


def load_formulas():
    """Load formulas and constants from JSON configuration file."""
    current_dir = os.path.dirname(os.path.abspath(__file__))
    formulas_path = os.path.join(current_dir, 'formulas.json')
    
    with open(formulas_path, 'r') as f:
        return json.load(f)


def _prepare_eval_context(formulas_config, context):
    """Prepare evaluation context with constants and built-in functions."""
    return {
        **formulas_config["constants"],
        **context,
        "sum": sum, "isinstance": isinstance, "dict": dict, "list": list,
        "str": str, "int": int, "float": float, "len": len, "min": min,
        "max": max, "abs": abs, "round": round
    }

def _evaluate_variables(variables, eval_context):
    """Evaluate formula variables."""
    for var_name, var_config in variables.items():
        if isinstance(var_config, dict) and "expression" in var_config:
            eval_context[var_name] = eval(var_config["expression"], eval_context)
        elif isinstance(var_config, list):
            eval_context[var_name] = var_config
        else:
            eval_context[var_name] = var_config

def _evaluate_dictionary_formula(formula_config, eval_context):
    """Evaluate dictionary formula (like source_emissions, scope_emissions)."""
    result = {}
    for key, value in formula_config.items():
        if isinstance(value, dict) and "expression" in value:
            result[key] = eval(value["expression"], eval_context)
        else:
            result[key] = value
    return result

def evaluate_formula(formula_name, formulas_config, context):
    """Evaluate a formula from the JSON configuration."""
    formula_config = formulas_config["formulas"][formula_name]
    eval_context = _prepare_eval_context(formulas_config, context)
    
    if "expression" in formula_config:
        if "variables" in formula_config:
            _evaluate_variables(formula_config["variables"], eval_context)
        return eval(formula_config["expression"], eval_context)
    else:
        return _evaluate_dictionary_formula(formula_config, eval_context)

def _extract_variables_from_expression(expression):
    """Extract variable names from a formula expression."""
    import re
    # Extract all valid Python identifiers (variable names)
    variables = re.findall(r'\b[a-zA-Z_]\w*\b', expression)
    # Filter out Python keywords and built-in functions
    keywords = {'if', 'else', 'and', 'or', 'not', 'in', 'is', 'True', 'False', 'None', 'sum', 'min', 'max', 'abs', 'round', 'len'}
    return [v for v in variables if v not in keywords]


def normalize_dict(data):
    """
    Normalize incoming dicts/lists into flat dictionaries.
    - Lowercase keys
    - Remove spaces and special characters
    """
    if isinstance(data, list):
        return {item["name"].replace(" ", "").replace("&", "").replace("-", "").lower(): item for item in data if "name" in item}
    elif isinstance(data, dict):
        normalized = {}
        for k, v in data.items():
            clean_key = str(k).replace(" ", "").replace("&", "").replace("-", "").replace("(", "").replace(")", "").replace("%", "").lower()
            normalized[clean_key] = v
        return normalized
    return {}


def _prepare_context(water_consumption, electricity_input, energy_supply, non_re_captive, thermal_energy, energy_grid_mix, simulation, simulation_type="pem"):
    """Prepare context for formula evaluation using actual model instances."""
    # Calculate grid EF from energy grid mix
    grid_ef = 0
    if energy_grid_mix:
        total_weighted_ef = sum(
            src_data.get("ef", 0) * src_data.get("value", 0) 
            for src_data in energy_grid_mix.values() 
            if isinstance(src_data, dict)
        )
        total_value = sum(
            src_data.get("value", 0) 
            for src_data in energy_grid_mix.values() 
            if isinstance(src_data, dict)
        )
        grid_ef = total_weighted_ef / total_value if total_value > 0 else 0
    
    # Extract fuel quantity based on simulation type
    fuel_quantity = 0
    if thermal_energy and energy_supply.thermal_energy and energy_supply.thermal_energy > 0:
        fuel_quantity = thermal_energy.fuel_quantity
    elif non_re_captive:
        fuel_quantity = non_re_captive.fuel_quantity
    
    return {
        # Water consumption fields
        "water_type_ef": water_consumption.water_type_emission_factor,
        "water_treatment_material_ef": water_consumption.water_treatment_material_ef,
        "electrolyser_water_consumption": water_consumption.electrolyzer_raw_water_consumption,
        "total_water_consumption": water_consumption.total_water_consumption,
        "water_consumption": water_consumption.total_water_consumption,
        
        # Electricity input fields
        "td_losses": electricity_input.td_losses,
        "fuel_ef": electricity_input.fuel_ef if electricity_input.fuel_ef else 2.99,
        "non_re_ef": electricity_input.non_re_captive_power_ef,
        
        # Energy supply fields
        "grid_electricity": energy_supply.grid_electricity,
        "non_re_captive_power": energy_supply.non_re_captive_power,
        "thermal_energy_supply": energy_supply.thermal_energy if energy_supply.thermal_energy else 0,
        "electricity_consumption": energy_supply.total_electricity_consumption,
        "grid_electricity_consumption": energy_supply.total_electricity_consumption,
        
        # Non-RE captive power
        "grid_connected": non_re_captive.grid_connected if non_re_captive else True,
        "fuel_quantity": fuel_quantity,
        
        # Simulation fields
        "hydrogen_production": max(simulation.hydrogen_production, 1),
        "operating_days": simulation.calculate_operating_days(),
        
        # Grid and source mix
        "energy_grid_mix": energy_grid_mix,
        "grid_ef": grid_ef,
        
        # Other defaults
        "fugitive_emission": 0,
        "embodied_emission": 0,
        "plant_capacity": 0,
        "water_source_emission": water_consumption.water_type_emission_factor,
        "simulation_type": simulation_type,
    }

def _store_formula_result(formula_name, result, context):
    """Store formula result and related variables in context."""
    # Handle special case for total_emission which returns a dictionary
    if formula_name == "total_emission" and isinstance(result, dict):
        # Extract the correct value based on simulation type
        simulation_type = context.get("simulation_type", "pem")
        result = result.get(simulation_type, 0)
    
    # Store the result with the same name for direct access
    context[formula_name] = result
    
    # Store specific results for dependent formulas
    if formula_name == "grid_emission":
        context["grid_emission"] = result
    elif formula_name == "non_re_captive_emission":
        context["non_re_captive_emission"] = result
    elif formula_name == "feed_stock_emission":
        context["feed_stock_emission"] = result
    elif formula_name == "electricity_emission":
        context["electricity_emission"] = result
    elif formula_name == "material_emission":
        context["material_emission"] = result
    elif formula_name == "steam_emission":
        context["steam_emission"] = result
    elif formula_name == "coproduct_emission":
        context["coproduct_emission"] = result
    elif formula_name == "total_emission":
        context["total_emission"] = result
    elif formula_name == "total_annual_emission":
        context["total_annual_emission"] = result

def _extract_emission_results(results, simulation_type="pem", context=None):
    """Extract final emission results from formula results."""
    # Handle total_emission dictionary case
    total_emission = results.get("total_emission", 0)
    if isinstance(total_emission, dict):
        # Extract the numeric value from the dictionary based on simulation type
        total_emission = total_emission.get(simulation_type, 0)
    
    emission_results = {
        "grid_emission": results.get("grid_emission", 0),
        "non_re_captive_power": results.get("non_re_captive_emission", 0),
        "feed_stock_emission": results.get("feed_stock_emission", 0),
        "electricity_emission": results.get("electricity_emission", 0),
        "steam_emission": results.get("steam_emission", 0),
        "material_emission": results.get("material_emission", 0),
        "coproduct_emission": results.get("coproduct_emission", 0),
        "total_emission": total_emission,
        "total_annual_emission": results.get("total_annual_emission", 0)
    }
    
    # Add solid oxide specific fields from context
    if simulation_type == "solid_oxide" and context:
        emission_results["total_energy_output"] = context.get("total_energy_output", 0)
        emission_results["allocation_ratio"] = context.get("allocation_ratio", 0)
    
    return emission_results

def _log_simulation_info(simulation):
    """Log basic simulation information."""
    logger.info("=" * 80)
    logger.info(f"STARTING EMISSION CALCULATIONS FOR {simulation.simulation_type.upper()} SIMULATION")
    logger.info("=" * 80)
    logger.info(f"Simulation ID: {simulation.id}")
    logger.info(f"Simulation Name: {simulation.name}")
    logger.info(f"Date Range: {simulation.start_date} to {simulation.end_date}")
    logger.info(f"Operating Days: {simulation.calculate_operating_days()}")
    logger.info(f"Hydrogen Production: {simulation.hydrogen_production} tons")

def _log_input_parameters(water_consumption, electricity_input, energy_supply, non_re_captive, thermal_energy, energy_grid_mix, simulation_type):
    """Log all input parameters."""
    logger.info("\n--- INPUT PARAMETERS ---")
    logger.info("Water Consumption:")
    logger.info(f"  • Water Type: {water_consumption.water_type}")
    logger.info(f"  • Water Type EF: {water_consumption.water_type_emission_factor:.6f} kg CO₂/kg H₂")
    logger.info(f"  • Water Treatment Material EF: {water_consumption.water_treatment_material_ef:.6f} kg CO₂/kg H₂")
    logger.info(f"  • Electrolyzer Raw Water: {water_consumption.electrolyzer_raw_water_consumption:.2f} kg H₂O/kg H₂")
    logger.info(f"  • Cooling Raw Water: {water_consumption.cooling_raw_water_consumption:.2f} kg H₂O/kg H₂")
    logger.info(f"  • Total Water Consumption: {water_consumption.total_water_consumption:.2f} kg")
    
    logger.info("\nElectricity Input:")
    logger.info(f"  • Water Treatment: {electricity_input.water_treatment_electricity:.2f} kWh/kg H₂")
    logger.info(f"  • Electrolyzer: {electricity_input.electrolyzer_electricity:.2f} kWh/kg H₂")
    logger.info(f"  • Drying & Purification: {electricity_input.drying_purification_electricity:.2f} kWh/kg H₂")
    logger.info(f"  • Compression: {electricity_input.compression_electricity:.2f} kWh/kg H₂")
    logger.info(f"  • Indian Grid EF: {electricity_input.indian_grid_ef:.3f} kg CO₂/kWh")
    logger.info(f"  • Non-RE Captive Power EF: {electricity_input.non_re_captive_power_ef:.3f} kg CO₂/kWh")
    logger.info(f"  • T&D Losses: {electricity_input.td_losses:.4f}")
    if simulation_type == "solid_oxide" and electricity_input.fuel_ef:
        logger.info(f"  • Fuel EF: {electricity_input.fuel_ef:.2f} kg CO₂e/kg Fuel")
        logger.info(f"  • Thermal Energy Consumption: {electricity_input.thermal_energy_consumption:.2f} kWh/kg H₂")
    
    logger.info("\nEnergy Supply:")
    logger.info(f"  • Total Electricity Consumption: {energy_supply.total_electricity_consumption:.2f} kWh")
    logger.info(f"  • Renewable Energy: {energy_supply.renewable_energy:.2f} kWh")
    logger.info(f"  • Grid Electricity: {energy_supply.grid_electricity:.2f} kWh")
    logger.info(f"  • Non-RE Captive Power: {energy_supply.non_re_captive_power:.2f} kWh")
    if simulation_type == "solid_oxide" and energy_supply.thermal_energy:
        logger.info(f"  • Thermal Energy: {energy_supply.thermal_energy:.2f} kWh")
    
    if non_re_captive:
        logger.info("\nNon-RE Captive Power:")
        logger.info(f"  • Grid Connected: {non_re_captive.grid_connected}")
        logger.info(f"  • Fuel Type: {non_re_captive.fuel_type}")
        logger.info(f"  • Fuel Quantity: {non_re_captive.fuel_quantity:.4f} kg/kWh")
    
    if thermal_energy and simulation_type == "solid_oxide":
        logger.info("\nThermal Energy (Solid Oxide):")
        logger.info(f"  • Source: {thermal_energy.source}")
        logger.info(f"  • Fuel Type: {thermal_energy.fuel_type}")
        logger.info(f"  • Fuel Quantity: {thermal_energy.fuel_quantity:.4f} kg/kWh")
    
    if energy_grid_mix:
        logger.info("\nEnergy Grid Mix:")
        for source, data in energy_grid_mix.items():
            if isinstance(data, dict):
                logger.info(f"  • {source}: {data.get('value', 0):.2f} (EF: {data.get('ef', 0):.3f})")

def _log_variables(variables, context):
    """Log variable values."""
    if not variables:
        return
    logger.info("Variables:")
    for var in sorted(set(variables)):
        if var in context:
            value = context[var]
            logger.info(f"  • {var} = {value:.6f}" if isinstance(value, (int, float)) else f"  • {var} = {value}")

def _log_intermediate_calculations(formula_config, formulas_config, context):
    """Log intermediate calculation steps."""
    if "variables" not in formula_config:
        return
    logger.info("Intermediate calculations:")
    eval_context = _prepare_eval_context(formulas_config, context)
    for var_name, var_config in formula_config["variables"].items():
        if isinstance(var_config, dict) and "expression" in var_config:
            var_value = eval(var_config["expression"], eval_context)
            eval_context[var_name] = var_value
            context[var_name] = var_value
            logger.info(f"  • {var_name} = {var_value:.8f}" if isinstance(var_value, (int, float)) else f"  • {var_name} = {var_value}")

def _log_formula_details(formula_name, formula_config, context, simulation_type, formulas_config):
    """Log formula expression and variables."""
    logger.info(f"\n--- Calculating: {formula_name.replace('_', ' ').title()} ---")
    
    if "expression" in formula_config:
        logger.info(f"Formula: {formula_config['expression']}")
        variables = _extract_variables_from_expression(formula_config["expression"])
        _log_variables(variables, context)
        _log_intermediate_calculations(formula_config, formulas_config, context)
    elif isinstance(formula_config, dict) and simulation_type in formula_config:
        logger.info(f"Formula ({simulation_type}): {formula_config[simulation_type]['expression']}")
        variables = _extract_variables_from_expression(formula_config[simulation_type]["expression"])
        _log_variables(variables, context)

def _calculate_formulas(formulas_config, context, simulation_type):
    """Calculate all formulas in order."""
    results = {}
    calculation_order = formulas_config["calculation_order"]
    
    logger.info("\n" + "=" * 80)
    logger.info("EMISSION CALCULATIONS")
    logger.info("=" * 80)
    
    for formula_name in calculation_order:
        if formula_name in formulas_config["formulas"]:
            try:
                formula_config = formulas_config["formulas"][formula_name]
                _log_formula_details(formula_name, formula_config, context, simulation_type, formulas_config)
                
                result = evaluate_formula(formula_name, formulas_config, context)
                results[formula_name] = result
                
                if isinstance(result, dict):
                    logger.info(f"✓ Result: {result.get(simulation_type, 0):.8f} kg CO₂e/kg H₂")
                elif isinstance(result, (int, float)):
                    logger.info(f"✓ Result: {result:.8f} kg CO₂e/kg H₂")
                else:
                    logger.info(f"✓ Result: {result}")
                
                _store_formula_result(formula_name, result, context)
            except Exception as e:
                logger.error(f"✗ Failed to calculate {formula_name}: {str(e)}")
                import traceback
                traceback.print_exc()
                results[formula_name] = 0
                _store_formula_result(formula_name, 0, context)
    
    return results

def _log_final_results(emission_results, simulation_type, context):
    """Log final emission results."""
    logger.info("\n" + "=" * 80)
    logger.info("FINAL RESULTS")
    logger.info("=" * 80)
    logger.info(f"Grid Emission:               {emission_results['grid_emission']:.8f} kg CO₂e/kg H₂")
    logger.info(f"Non-RE Captive Power:        {emission_results['non_re_captive_power']:.8f} kg CO₂e/kg H₂")
    logger.info(f"Feed Stock Emission:         {emission_results['feed_stock_emission']:.8f} kg CO₂e/kg H₂")
    logger.info(f"Electricity Emission:        {emission_results['electricity_emission']:.8f} kg CO₂e/kg H₂")
    logger.info(f"Material Emission:           {emission_results['material_emission']:.8f} kg CO₂e/kg H₂")
    if 'steam_emission' in emission_results:
        logger.info(f"Steam Emission:              {emission_results['steam_emission']:.8f} kg CO₂e/kg H₂")
    if 'coproduct_emission' in emission_results:
        logger.info(f"Co-product Emission:         {emission_results['coproduct_emission']:.8f} kg CO₂e/kg H₂")
    logger.info("-" * 80)
    logger.info(f"TOTAL EMISSION:              {emission_results['total_emission']:.8f} kg CO₂e/kg H₂")
    logger.info(f"ANNUAL EMISSION:             {emission_results['total_annual_emission']:.8f} kg CO₂e")
    
    if simulation_type == "solid_oxide":
        logger.info("-" * 80)
        logger.info(f"Total Energy Output:         {context.get('total_energy_output', 0):.8f} MJ")
        logger.info(f"Allocation Ratio:            {context.get('allocation_ratio', 0):.8f}")
    
    logger.info("=" * 80 + "\n")

def calculate_emission_results(simulation, water_consumption, electricity_input, energy_supply, non_re_captive, thermal_energy, energy_grid_mix, simulation_type="pem"):
    """Calculate GHCI emission results using actual model instances."""
    formulas_config = load_formulas()
    energy_grid_mix = normalize_dict(energy_grid_mix)
    
    _log_simulation_info(simulation)
    _log_input_parameters(water_consumption, electricity_input, energy_supply, non_re_captive, thermal_energy, energy_grid_mix, simulation_type)
    
    context = _prepare_context(water_consumption, electricity_input, energy_supply, non_re_captive, thermal_energy, energy_grid_mix, simulation, simulation_type)
    results = _calculate_formulas(formulas_config, context, simulation_type)
    emission_results = _extract_emission_results(results, simulation_type, context)
    
    _log_final_results(emission_results, simulation_type, context)
    
    return emission_results


def save_simulation_results(simulation, energy_grid_mix):
    """Save calculated emission results to database by fetching model instances."""
    # Fetch the related model instances from the database
    water_consumption = WaterConsumption.objects.get(simulation=simulation)
    electricity_input = ElectricityInput.objects.get(simulation=simulation)
    energy_supply = EnergySupply.objects.get(simulation=simulation)
    
    # These may or may not exist depending on simulation type
    try:
        non_re_captive = NonReCaptivePower.objects.get(simulation=simulation)
    except NonReCaptivePower.DoesNotExist:
        non_re_captive = None
    
    try:
        thermal_energy = ThermalEnergy.objects.get(simulation=simulation)
    except ThermalEnergy.DoesNotExist:
        thermal_energy = None
    
    # Calculate emissions using the actual model instances
    emission_data = calculate_emission_results(
        simulation, 
        water_consumption, 
        electricity_input, 
        energy_supply, 
        non_re_captive, 
        thermal_energy, 
        energy_grid_mix, 
        simulation.simulation_type
    )

    # Save results based on simulation type
    if simulation.simulation_type == 'pem':
        PemResults.objects.update_or_create(
            simulation=simulation,
            defaults={
                "grid_emission": emission_data.get("grid_emission", 0),
                "non_re_captive_power": emission_data.get("non_re_captive_power", 0),
                "feed_stock_emission": emission_data.get("feed_stock_emission", 0),
                "electricity_emission": emission_data.get("electricity_emission", 0),
                "material_emission": emission_data.get("material_emission", 0),
                "coproduct_emission": emission_data.get("coproduct_emission", 0),
                "total_emission": emission_data.get("total_emission", 0),
                "total_annual_emission": emission_data.get("total_annual_emission", 0),
            }
        )
    elif simulation.simulation_type == 'alkaline':
        AlkalineResults.objects.update_or_create(
            simulation=simulation,
            defaults={
                "grid_emission": emission_data.get("grid_emission", 0),
                "non_re_captive_power": emission_data.get("non_re_captive_power", 0),
                "feed_stock_emission": emission_data.get("feed_stock_emission", 0),
                "electricity_emission": emission_data.get("electricity_emission", 0),
                "steam_emission": emission_data.get("steam_emission", 0),
                "material_emission": emission_data.get("material_emission", 0),
                "coproduct_emission": emission_data.get("coproduct_emission", 0),
                "total_emission": emission_data.get("total_emission", 0),
                "total_annual_emission": emission_data.get("total_annual_emission", 0),
            }
        )
    elif simulation.simulation_type == 'solid_oxide':
        SolidOxideResults.objects.update_or_create(
            simulation=simulation,
            defaults={
                "grid_emission": emission_data.get("grid_emission", 0),
                "non_re_captive_power": emission_data.get("non_re_captive_power", 0),
                "feed_stock_emission": emission_data.get("feed_stock_emission", 0),
                "electricity_emission": emission_data.get("electricity_emission", 0),
                "steam_emission": emission_data.get("steam_emission", 0),
                "material_emission": emission_data.get("material_emission", 0),
                "coproduct_emission": emission_data.get("coproduct_emission", 0),
                "total_emission": emission_data.get("total_emission", 0),
                "total_annual_emission": emission_data.get("total_annual_emission", 0),
                "total_energy_output": emission_data.get("total_energy_output", 0),
                "allocation_ratio": emission_data.get("allocation_ratio", 0),
            }
        )
