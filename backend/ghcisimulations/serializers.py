from rest_framework import serializers
from .models import (
    Simulation, WaterConsumption, ElectricityInput, EnergySupply, 
    NonReCaptivePower, ThermalEnergy, PemResults, AlkalineResults, SolidOxideResults
)

class WaterConsumptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = WaterConsumption
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }
    
    def to_internal_value(self, data):
        # Map frontend field names to backend field names
        if 'water_type_ef' in data:
            data = data.copy()
            data['water_type'] = data.pop('water_type_ef')
        return super().to_internal_value(data)

class ElectricityInputSerializer(serializers.ModelSerializer):
    class Meta:
        model = ElectricityInput
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }
    
    def to_internal_value(self, data):
        # Map frontend field names to backend field names
        if 'drying_purification' in data:
            data = data.copy()
            data['drying_purification_electricity'] = data.pop('drying_purification')
        return super().to_internal_value(data)

class EnergySupplySerializer(serializers.ModelSerializer):
    class Meta:
        model = EnergySupply
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }

class NonReCaptivePowerSerializer(serializers.ModelSerializer):
    class Meta:
        model = NonReCaptivePower
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }
    
    def to_internal_value(self, data):
        # Map frontend field names to backend field names
        if 'fuel_quantity' in data and 'fuel_quantity_value' in data:
            data = data.copy()
            data['fuel_type'] = data.pop('fuel_quantity')
            data['fuel_quantity'] = data.pop('fuel_quantity_value')
        return super().to_internal_value(data)

class ThermalEnergySerializer(serializers.ModelSerializer):
    class Meta:
        model = ThermalEnergy
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }
    
    def to_internal_value(self, data):
        # Map frontend field names to backend field names
        if 'fuel_quantity' in data and 'fuel_quantity_value' in data:
            data = data.copy()
            data['fuel_type'] = data.pop('fuel_quantity')
            data['fuel_quantity'] = data.pop('fuel_quantity_value')
        return super().to_internal_value(data)

class PemResultsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PemResults
        fields = '__all__'

class AlkalineResultsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AlkalineResults
        fields = '__all__'

class SolidOxideResultsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SolidOxideResults
        fields = '__all__'

class SimulationSerializer(serializers.ModelSerializer):
    water_consumption = WaterConsumptionSerializer(read_only=True)
    electricity_input = ElectricityInputSerializer(read_only=True)
    energy_supply = EnergySupplySerializer(read_only=True)
    non_re_captive_power = NonReCaptivePowerSerializer(read_only=True)
    thermal_energy = ThermalEnergySerializer(read_only=True)
    pem_results = PemResultsSerializer(read_only=True)
    alkaline_results = AlkalineResultsSerializer(read_only=True)
    solid_oxide_results = SolidOxideResultsSerializer(read_only=True)
    
    class Meta:
        model = Simulation
        fields = [
            'id', 'user', 'method', 'name', 'simulation_type', 'start_date', 'end_date',
            'created_at', 'simulation_number', 'hydrogen_production',
            'water_consumption', 'electricity_input', 'energy_supply',
            'non_re_captive_power', 'thermal_energy', 'pem_results',
            'alkaline_results', 'solid_oxide_results'
        ]

class SimulationCreateSerializer(serializers.ModelSerializer):
    # Nested serializers for creating related objects
    water_consumption = WaterConsumptionSerializer()
    electricity_input = ElectricityInputSerializer()
    energy_supply = EnergySupplySerializer()
    non_re_captive_power = NonReCaptivePowerSerializer()
    thermal_energy = ThermalEnergySerializer(required=False)
    
    # Map frontend simulation_name to backend name field
    simulation_name = serializers.CharField(write_only=True)
    
    class Meta:
        model = Simulation
        fields = [
            'id', 'simulation_name', 'simulation_type', 'start_date', 'end_date', 'hydrogen_production',
            'water_consumption', 'electricity_input', 'energy_supply',
            'non_re_captive_power', 'thermal_energy'
        ]
    
    def create(self, validated_data):
        # Extract nested data
        water_data = validated_data.pop('water_consumption', {})
        electricity_data = validated_data.pop('electricity_input', {})
        energy_data = validated_data.pop('energy_supply', {})
        non_re_data = validated_data.pop('non_re_captive_power', {})
        thermal_data = validated_data.pop('thermal_energy', None)
        
        # Map simulation_name to name
        if 'simulation_name' in validated_data:
            validated_data['name'] = validated_data.pop('simulation_name')
        
        # Get or create a default production method for GHCI simulations
        from accounts.models import ProductionMethod
        method, _ = ProductionMethod.objects.get_or_create(
            name=f"GHCI {validated_data.get('simulation_type', 'pem').upper()} Method",
            defaults={
                'description': f'Default production method for GHCI {validated_data.get("simulation_type", "pem")} simulations',
                'base_efficiency': 0.7,
                'base_cost': 1000.0,
                'simulation_type': validated_data.get('simulation_type', 'pem'),
                'is_active': True
            }
        )
        validated_data['method'] = method
        
        # Assign simulation number
        user = self.context['request'].user
        last_sim = Simulation.objects.filter(user=user).order_by('-simulation_number').first()
        next_number = 1 if not last_sim or not last_sim.simulation_number else last_sim.simulation_number + 1
        
        # Ensure the simulation number is unique for this user
        while Simulation.objects.filter(user=user, simulation_number=next_number).exists():
            next_number += 1
            
        validated_data['simulation_number'] = next_number
        
        # Create simulation
        simulation = Simulation.objects.create(**validated_data)
        
        # Create related objects
        WaterConsumption.objects.create(simulation=simulation, **water_data)
        ElectricityInput.objects.create(simulation=simulation, **electricity_data)
        EnergySupply.objects.create(simulation=simulation, **energy_data)
        NonReCaptivePower.objects.create(simulation=simulation, **non_re_data)
        
        if thermal_data:
            ThermalEnergy.objects.create(simulation=simulation, **thermal_data)
        
        return simulation