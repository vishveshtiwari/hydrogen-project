import json
import os
from .models import EmissionResults, EnergySourceMix, EnergyGridMix, WaterSourceEmission, HeatSource, SolidOxideInput


HEAT_SOURCE_DEFAULT_FACTORS = {
    "natural gas": 0.44,
    "electricity": 0.0,
    "waste heat": 0.0,
}

def load_formulas():
    current_dir = os.path.dirname(os.path.abspath(__file__))
    formulas_path = os.path.join(current_dir, 'formulas.json')
    with open(formulas_path, 'r') as f:
        return json.load(f)

def normalize_dict(data):
    if isinstance(data, dict):
        normalized = {}
        for k, v in data.items():
            clean_key = str(k).replace(" ","").replace("&","").replace("-","").replace("(","").replace(")","").replace("%","").lower()
            normalized[clean_key] = v
        return normalized
    return {}

def _prepare_eval_context(formulas_config, context):
    return {
        **formulas_config["constants"],
        **context,
        "sum": sum, "isinstance": isinstance, "dict": dict, "list": list,
        "str": str, "int": int, "float": float, "len": len, "min": min,
        "max": max, "abs": abs, "round": round
    }

def _evaluate_variables(variables, eval_context):
    for var_name, var_config in variables.items():
        if isinstance(var_config, dict) and "expression" in var_config:
            eval_context[var_name] = eval(var_config["expression"], eval_context)
        elif isinstance(var_config, list):
            eval_context[var_name] = var_config
        else:
            eval_context[var_name] = var_config

def evaluate_formula(formula_name, formulas_config, context):
    formula_config = formulas_config["formulas"][formula_name]
    eval_context = _prepare_eval_context(formulas_config, context)
    if "expression" in formula_config:
        if "variables" in formula_config:
            _evaluate_variables(formula_config["variables"], eval_context)
        return eval(formula_config["expression"], eval_context)
    return None

def _prepare_context(input_obj, energy_source_mix, energy_grid_mix, water_source_emission, heat_source, energy_source_mix_ef=None):
    def _resolve_heat_source_factor():
        heat_source_type = getattr(heat_source, "heat_source_type", "") or ""
        supplied_factor = getattr(heat_source, "heat_source_emission", None)
        if supplied_factor is not None:
            return supplied_factor
        return HEAT_SOURCE_DEFAULT_FACTORS.get(heat_source_type.strip().lower(), 0.0)

    return {
        "operating_days": input_obj.operating_days,
        "water_consumption": input_obj.water_consumption,
        "electricity_consumption": input_obj.electricity_consumption,
        "thermal_consumption": input_obj.thermal_consumption,
        "embodied_emission": input_obj.embodied_emission,
        "plant_capacity": input_obj.plant_capacity,
        "oxygen_production": input_obj.oxygen_production,
        "hydrogen_production": input_obj.hydrogen_production,
        "fugitive_emission": input_obj.fugitive_emission,
        "water_source_emission": getattr(water_source_emission, "water_source_emission", 0),
        "heat_source_type": getattr(heat_source, "heat_source_type", None),
        "heat_source_emission": getattr(heat_source, "heat_source_emission", 0),
        "heat_source_value": getattr(heat_source, "heat_source_value", 0),
        "heat_source_emission_factor": _resolve_heat_source_factor(),
        "energy_source_mix": {k: getattr(energy_source_mix, k, 0) for k in ["grid","biomass","coal","hydroelectric","natural_gas","nuclear","oil","solar","wind"]},
        "energy_source_mix_ef": {k: getattr(energy_source_mix_ef, k, 0) if energy_source_mix_ef else 0 for k in ["grid","biomass","coal","hydroelectric","natural_gas","nuclear","oil","solar","wind"]},
        "energy_grid_mix": {k: {"ef": getattr(energy_grid_mix, k, 0)} for k in ["grid","biomass","coal","hydroelectric","natural_gas","nuclear","oil","solar","wind"]}
    }

def calculate_emission_results(input_obj, energy_source_mix, energy_grid_mix, water_source_emission, heat_source, energy_source_mix_ef=None):
    formulas_config = load_formulas()
    context = _prepare_context(input_obj, energy_source_mix, energy_grid_mix, water_source_emission, heat_source, energy_source_mix_ef)
    results = {}
    for formula_name in formulas_config["calculation_order"]:
        if formula_name in formulas_config["formulas"]:
            try:
                result = evaluate_formula(formula_name, formulas_config, context)
                results[formula_name] = result
                context[formula_name + "_result"] = result
            except Exception as e:
                print(f"ERROR evaluating formula {formula_name}: {e}")
                results[formula_name] = 0
    # Map results to EmissionResults fields
    return {
        "water_emission": results.get("water_emission", 0),
        "electricity_emission": results.get("electricity_emission", 0),
        "thermal_emission": results.get("thermal_emission", 0),
        "embodied_solid_oxide": results.get("embodied_solid_oxide", 0),
        "embodied_re": results.get("embodied_re", 0),
        "total_emission_per_kg": results.get("total_emission_per_kg", 0),
        "scope1": results.get("scope1", 0),
        "scope2": results.get("scope2", 0),
        "scope3": results.get("scope3", 0),
        "total_annual_emission": results.get("total_annual_emission", 0)
    }

def save_simulation_results(simulation, input_obj, energy_source_mix, energy_grid_mix, water_source_emission, heat_source, energy_source_mix_ef=None):
    emission_data = calculate_emission_results(input_obj, energy_source_mix, energy_grid_mix, water_source_emission, heat_source, energy_source_mix_ef)
    EmissionResults.objects.update_or_create(
        simulation=simulation,
        defaults={
            "user": simulation.user,
            "method": simulation.method,
            "water_emission": emission_data["water_emission"],
            "electricity_emission": emission_data["electricity_emission"],
            "thermal_emission": emission_data["thermal_emission"],
            "embodied_solid_oxide": emission_data["embodied_solid_oxide"],
            "embodied_re": emission_data["embodied_re"],
            "total_emission_per_kg": emission_data["total_emission_per_kg"],
            "scope1": emission_data["scope1"],
            "scope2": emission_data["scope2"],
            "scope3": emission_data["scope3"],
            "total_annual_emission": emission_data["total_annual_emission"]
        }
    )
    EnergySourceMix.objects.update_or_create(
        simulation=simulation,
        defaults={k: getattr(energy_source_mix, k, 0) for k in ["grid","biomass","coal","hydroelectric","natural_gas","nuclear","oil","solar","wind"]}
    )
    EnergyGridMix.objects.update_or_create(
        simulation=simulation,
        defaults={k: getattr(energy_grid_mix, k, 0) for k in ["biomass","coal","hydroelectric","oil_gas","nuclear","solar","wind","td_losses"]}
    )
    WaterSourceEmission.objects.update_or_create(
        simulation=simulation,
        defaults={
            "water_source": getattr(water_source_emission, "water_source", ""),
            "water_source_emission": getattr(water_source_emission, "water_source_emission", 0)
        }
    )
    HeatSource.objects.update_or_create(
        simulation=simulation,
        defaults={
            "heat_source_type": getattr(heat_source, "heat_source_type", ""),
            "heat_source_emission": getattr(heat_source, "heat_source_emission", 0)
        }
    )
    SolidOxideInput.objects.update_or_create(
        simulation=simulation,
        defaults={
            "operating_days": input_obj.operating_days,
            "water_consumption": input_obj.water_consumption,
            "electricity_consumption": input_obj.electricity_consumption,
            "thermal_consumption": input_obj.thermal_consumption,
            "embodied_emission": input_obj.embodied_emission,
            "plant_capacity": input_obj.plant_capacity,
            "oxygen_production": input_obj.oxygen_production,
            "hydrogen_production": input_obj.hydrogen_production,
            "fugitive_emission": input_obj.fugitive_emission,
            "water_source": getattr(input_obj, "water_source", "Surface Water"),
            "water_source_emission": getattr(input_obj, "water_source_emission", 0.000551655)
        }
    )
