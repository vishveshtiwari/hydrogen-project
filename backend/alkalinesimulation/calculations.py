import json
import os
from .models import EmissionResults, EnergySourceMix, EnergyGridMix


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


def _prepare_context(alkaline_input, energy_grid_mix, energy_source_mix):
    """Prepare context for formula evaluation."""
    return {
        **alkaline_input,
        "energy_grid_mix": energy_grid_mix,
        "energy_source_mix": energy_source_mix,
        "grid_electricity_consumption": alkaline_input["electricityConsumption"],
        "electricity_consumption": alkaline_input["electricityConsumption"],
        "fugitive_emission": alkaline_input["fugitiveEmission"],
        "water_consumption": alkaline_input["waterConsumption"],
        "water_source_emission": alkaline_input["waterSourceEmission"],
        "embodied_emission": alkaline_input["embodiedEmission"],
        "hydrogen_production": alkaline_input["hydrogenProduction"],
        "plant_capacity": alkaline_input["plantCapacity"],
        "operating_days": alkaline_input["operatingDays"]
    }

def _store_formula_result(formula_name, result, context, formulas_config):
    """Store formula result and related variables in context."""
    result_mappings = {
        "grid_source_ef": "grid_source",
        "electricity_emission": "electricity_emission_result",
        "embodied_re_emission": "embodied_re_emission_result",
        "scaling_factor": "scaling_factor",
        "scope1_emission": "scope1_emission_result",
        "scope2_emission": "scope2_emission_result",
        "scope3_emission": "scope3_emission_result"
    }
    
    if formula_name in result_mappings:
        context[result_mappings[formula_name]] = result
    
    if formula_name == "grid_source_ef":
        td_losses_percentage = formulas_config["constants"]["td_losses_percentage"]
        percentage_divisor = formulas_config["constants"]["percentage_divisor"]
        context["td_losses"] = td_losses_percentage / percentage_divisor if td_losses_percentage > 1 else td_losses_percentage

def _extract_emission_results(results):
    """Extract final emission results from formula results."""
    source_emissions = results.get("source_emissions", {}) if isinstance(results.get("source_emissions"), dict) else {}
    scope_emissions = results.get("scope_emissions", {}) if isinstance(results.get("scope_emissions"), dict) else {}
    
    return {
        "electricity": source_emissions.get("electricity", 0),
        "fugitiveEmission": source_emissions.get("fugitive_emission", 0),
        "waterSource": source_emissions.get("water_source_emission", 0),
        "embodiedAlkaline": source_emissions.get("embodied_alkaline", 0),
        "embodiedRe": source_emissions.get("embodied_re", 0),
        "totalEmission": source_emissions.get("total_emission", 0),
        "scope1": scope_emissions.get("scope1", 0),
        "scope2": scope_emissions.get("scope2", 0),
        "scope3": scope_emissions.get("scope3", 0),
        "totalAnnualEmission": scope_emissions.get("total_annual_emission", 0)
    }

def calculate_emission_results(alkaline_input, energy_grid_mix, energy_source_mix):
    """
    Calculate Alkaline emission results using formulas from JSON configuration.
    """
    formulas_config = load_formulas()
    energy_grid_mix = normalize_dict(energy_grid_mix)
    
    print("DEBUG - Normalized keys:")
    print("  energy_grid_mix:", list(energy_grid_mix.keys()))
    print("DEBUG - energy_source_mix:", energy_source_mix)

    context = _prepare_context(alkaline_input, energy_grid_mix, energy_source_mix)
    results = {}
    calculation_order = formulas_config["calculation_order"]
    
    for formula_name in calculation_order:
        if formula_name in formulas_config["formulas"]:
            try:
                print(f"DEBUG - Evaluating formula: {formula_name}")
                result = evaluate_formula(formula_name, formulas_config, context)
                results[formula_name] = result
                print(f"DEBUG - Formula {formula_name} result: {result}")
                _store_formula_result(formula_name, result, context, formulas_config)
            except Exception as e:
                print(f"ERROR evaluating formula {formula_name}: {e}")
                import traceback
                traceback.print_exc()
                results[formula_name] = 0

    emission_results = _extract_emission_results(results)
    print("DEBUG - Final emission_results:", emission_results)
    return emission_results


def save_simulation_results(simulation, alkaline_input, energy_source_mix, energy_grid_mix):
    """Save calculated emission results to database."""
    emission_data = calculate_emission_results(
        alkaline_input, energy_grid_mix, energy_source_mix
    )

    # Save EmissionResults
    EmissionResults.objects.update_or_create(
        simulation=simulation,
        defaults={
            "user": simulation.user,
            "method": simulation.method,
            "electricity": emission_data["electricity"],
            "fugitive_emission": emission_data["fugitiveEmission"],
            "water_source": emission_data["waterSource"],
            "embodied_alkaline": emission_data["embodiedAlkaline"],
            "embodied_re": emission_data["embodiedRe"],
            "total_emission_per_kg": emission_data["totalEmission"],
            "scope1": emission_data["scope1"],
            "scope2": emission_data["scope2"],
            "scope3": emission_data["scope3"],
            "total_annual_emission": emission_data["totalAnnualEmission"],
        }
    )

    # Save EnergySourceMix
    EnergySourceMix.objects.update_or_create(
        simulation=simulation,
        defaults={
            "grid": energy_source_mix.get("grid", 0),
            "biomass": energy_source_mix.get("biomass", 0),
            "coal": energy_source_mix.get("coal", 0),
            "hydroelectric": energy_source_mix.get("hydroelectric", 0),
            "natural_gas": energy_source_mix.get("natural_gas", 0),
            "nuclear": energy_source_mix.get("nuclear", 0),
            "oil": energy_source_mix.get("oil", 0),
            "solar": energy_source_mix.get("solar", 0),
            "wind": energy_source_mix.get("wind", 0),
        }
    )

    # Save EnergyGridMix
    EnergyGridMix.objects.update_or_create(
        simulation=simulation,
        defaults={
            "biomass": energy_grid_mix.get("biomass", {}).get("value", 0),
            "coal": energy_grid_mix.get("coal", {}).get("value", 0),
            "hydroelectric": energy_grid_mix.get("hydroelectric", {}).get("value", 0),
            "oil_gas": energy_grid_mix.get("oil_gas", {}).get("value", 0),
            "nuclear": energy_grid_mix.get("nuclear", {}).get("value", 0),
            "solar": energy_grid_mix.get("solar", {}).get("value", 0),
            "wind": energy_grid_mix.get("wind", {}).get("value", 0),
            "td_losses": energy_grid_mix.get("td_losses", {}).get("value", 0),
        }
    )
