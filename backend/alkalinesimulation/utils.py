"""
Utility functions for Alkaline simulation input data
"""
from typing import Dict, Any, Optional


def get_alkaline_simulation_input_data(simulation) -> Optional[Dict[str, Any]]:
    """
    Fetch complete input data for an Alkaline simulation
    
    Args:
        simulation: The Alkaline simulation object
    
    Returns:
        Dictionary containing all input data or None if not found
    """
    try:
        # Get the main input data
        alkaline_input = simulation.alkalineinput_set.first()
        if not alkaline_input:
            return None
            
        # Get energy mix data
        energy_grid_mix = getattr(simulation, 'energygridmix', None)
        energy_source_mix = getattr(simulation, 'energy_source_mix', None)
        
        # Build the input data structure
        input_data = {
            "simulation_id": simulation.id,
            "simulation_number": simulation.simulation_number,
            "simulation_name": simulation.name,
            "method": simulation.method.id,
            "method_name": simulation.method.name,
            "created_at": simulation.created_at,
        }
        
        # Add Alkaline-specific input data
        input_data["alkaline_input"] = {
            "operating_days": alkaline_input.operating_days,
            "plant_capacity": alkaline_input.plant_capacity,
            "oxygen_production": alkaline_input.oxygen_production,
            "hydrogen_production": alkaline_input.hydrogen_production,
            "water_consumption": alkaline_input.water_consumption,
            "electricity_consumption": alkaline_input.electricity_consumption,
            "embodied_emission": alkaline_input.embodied_emission,
            "fugitive_emission": alkaline_input.fugitive_emission,
            "water_source": alkaline_input.water_source,
            "water_source_emission": alkaline_input.water_source_emission,
        }
        
        # Add energy mix data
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
        
        return input_data
        
    except Exception as e:
        print(f"Error fetching Alkaline input data: {e}")
        return None


def get_alkaline_simulation_summary(simulation) -> Dict[str, Any]:
    """
    Get a summary of Alkaline simulation data for listing purposes
    
    Args:
        simulation: The Alkaline simulation object
    
    Returns:
        Dictionary with basic simulation info
    """
    return {
        "id": simulation.id,
        "simulation_number": simulation.simulation_number,
        "name": simulation.name,
        "method": simulation.method.name,
        "method_id": simulation.method.id,
        "created_at": simulation.created_at,
        "simulation_type": "alkaline",
    }
