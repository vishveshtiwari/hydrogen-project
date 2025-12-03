"""
Utility functions for Solid Oxide simulation input data
"""
from typing import Dict, Any, Optional

def get_solid_oxide_simulation_input_data(simulation) -> Optional[Dict[str, Any]]:
    """
    Fetch complete input data for a Solid Oxide simulation
    """
    try:
        input_obj = simulation.solidoxideinput_set.first()
        if not input_obj:
            return None
        energy_grid_mix = getattr(simulation, 'energygridmix', None)
        energy_source_mix = getattr(simulation, 'energy_source_mix', None)
        water_source_emission = getattr(simulation, 'watersourceemission', None)
        heat_source = getattr(simulation, 'heatsource', None)
        input_data = {
            "simulation_id": simulation.id,
            "simulation_number": simulation.simulation_number,
            "simulation_name": simulation.name,
            "method": simulation.method.id,
            "method_name": simulation.method.name,
            "created_at": simulation.created_at,
        }
        input_data["solidoxide_input"] = {
            "operating_days": input_obj.operating_days,
            "plant_capacity": input_obj.plant_capacity,
            "oxygen_production": input_obj.oxygen_production,
            "hydrogen_production": input_obj.hydrogen_production,
            "water_consumption": input_obj.water_consumption,
            "electricity_consumption": input_obj.electricity_consumption,
            "thermal_consumption": input_obj.thermal_consumption,
            "embodied_emission": input_obj.embodied_emission,
            "fugitive_emission": input_obj.fugitive_emission,
        }
        if energy_grid_mix:
            input_data["energy_grid_mix"] = {
                "biomass": energy_grid_mix.biomass,
                "coal": energy_grid_mix.coal,
                "hydroelectric": energy_grid_mix.hydroelectric,
                "oil_gas": energy_grid_mix.oil_gas,
                "nuclear": energy_grid_mix.nuclear,
                "solar": energy_grid_mix.solar,
                "wind": energy_grid_mix.wind,
                "td_losses": energy_grid_mix.td_losses,
            }
        if energy_source_mix:
            input_data["energy_source_mix"] = {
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
        if water_source_emission:
            input_data["water_source_emission"] = {
                "water_source": water_source_emission.water_source,
                "water_source_emission": water_source_emission.water_source_emission,
            }
        if heat_source:
            input_data["heat_source"] = {
                "heat_source_type": heat_source.heat_source_type,
                "heat_source_emission": heat_source.heat_source_emission,
            }
        return input_data
    except Exception as e:
        print(f"Error fetching Solid Oxide input data: {e}")
        return None

def get_solid_oxide_simulation_summary(simulation) -> Dict[str, Any]:
    """
    Get a summary of Solid Oxide simulation data for listing purposes
    """
    return {
        "id": simulation.id,
        "simulation_number": simulation.simulation_number,
        "name": simulation.name,
        "method": simulation.method.name,
        "method_id": simulation.method.id,
        "created_at": simulation.created_at,
        "simulation_type": "solid_oxide",
    }
