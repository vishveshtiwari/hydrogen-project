from rest_framework import serializers
import logging
from .models import (
    Simulation, General, PlantPerformance, Tariffs, WaterSystem,
    StorageDispensing, Site, DirectCAPEX, IndirectOwner,
    FixedOPEX, Result
)

logger = logging.getLogger(__name__)

class GeneralSerializer(serializers.ModelSerializer):
    class Meta:
        model = General
        fields = '__all__'        
        read_only_fields = ['user', 'created_at', 'simulation_number']
        extra_kwargs = {
            'user': {'required': False},
            'method': {'required': True},
            'name': {'required': True},
            'simulation_type': {'required': True},
        }

class PlantPerformanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlantPerformance
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }

class TariffsSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tariffs
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }                

class WaterSystemSerializer(serializers.ModelSerializer):
    class Meta:
        model = WaterSystem
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }

class StorageDispensingSerializer(serializers.ModelSerializer):
    class Meta:
        model = StorageDispensing
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }

class SiteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Site
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }

class DirectCAPEXSerializer(serializers.ModelSerializer):
    class Meta:
        model = DirectCAPEX
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }

class IndirectOwnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = IndirectOwner
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }    

class FixedOPEXSerializer(serializers.ModelSerializer):
    class Meta:
        model = FixedOPEX
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }


# Unified Result serializer
class ResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = Result
        fields = '__all__'
        extra_kwargs = {
            'simulation': {'required': False}
        }


class SimulationSerializer(serializers.ModelSerializer):
    General = GeneralSerializer(read_only=True)
    PlantPerformance = PlantPerformanceSerializer(read_only=True)
    Tariffs = TariffsSerializer(read_only=True)
    WaterSystem = WaterSystemSerializer(read_only=True)
    StorageDispensing = StorageDispensingSerializer(read_only=True)
    Site = SiteSerializer(read_only=True)
    DirectCAPEX = DirectCAPEXSerializer(read_only=True)
    IndirectOwner = IndirectOwnerSerializer(read_only=True)
    FixedOPEX = FixedOPEXSerializer(read_only=True)
    result = ResultSerializer(read_only=True)

    class Meta:
        model = Simulation
        fields = [
            'id', 'user', 'created_at', 'simulation_number', 'method', 'name', 'simulation_type', 'General', 'PlantPerformance', 'Tariffs', 'WaterSystem',
            'StorageDispensing', 'Site', 'DirectCAPEX', 'IndirectOwner', 'FixedOPEX', 'result',
        ]
        read_only_fields = ['user', 'created_at', 'simulation_number']
        extra_kwargs = {
            'user': {'required': False},
            'method': {'required': True},
            'name': {'required': True},
            'simulation_type': {'required': True},
        }

class SimulationCreateSerializer(serializers.ModelSerializer):
    simulation_name = serializers.CharField(write_only=True)

    class Meta:
        model = Simulation
        fields = ['id', 'user', 'method', 'name', 'simulation_type', 'created_at', 'simulation_number', 'simulation_name']
        read_only_fields = ['user', 'created_at', 'simulation_number']
        extra_kwargs = {
            'user': {'required': False},
            'method': {'required': False},
            'name': {'required': False},
            'simulation_type': {'required': True},
        }
    def create(self, validated_data):
        # Remove nested serializer data that we don't need for cost analysis
        validated_data.pop('General', None)
        validated_data.pop('PlantPerformance', None)
        validated_data.pop('Tariffs', None)
        validated_data.pop('WaterSystem', None)
        validated_data.pop('StorageDispensing', None)
        validated_data.pop('Site', None)
        validated_data.pop('DirectCAPEX', None)
        validated_data.pop('IndirectOwner', None)
        validated_data.pop('FixedOPEX', None)

        simulation_name = validated_data.pop('simulation_name', None)
        if simulation_name:
            validated_data['name'] = simulation_name

        from accounts.models import ProductionMethod
        method, _ = ProductionMethod.objects.get_or_create(
            name=f"Cost_Analysis {validated_data.get('simulation_type', 'pem').upper()} Method",
            defaults={
                'description': f'Default production method for Cost_Analysis {validated_data.get("simulation_type", "pem")} simulations',
                'base_efficiency': 0.7,
                'base_cost': 1000.0,
                'simulation_type': validated_data.get('simulation_type', 'pem'),
                'is_active': True
            }
        )
        validated_data['method'] = method

        user = self.context['request'].user
        last_sim = Simulation.objects.filter(user=user).order_by('-simulation_number').first()
        next_number = 1 if not last_sim or not last_sim.simulation_number else last_sim.simulation_number + 1

        while Simulation.objects.filter(user=user, simulation_number=next_number).exists():
            next_number += 1

        validated_data['simulation_number'] = next_number

        simulation = Simulation.objects.create(user=user, **validated_data)
        return simulation

    def to_internal_value(self, data):
        """
        Accept flat form payloads from the frontend that include many cost-analysis input keys.
        Filter out keys that are not declared fields or known nested blocks so DRF doesn't raise
        """ 
        if isinstance(data, dict):
            allowed_top_level = set(self.fields.keys())
            # allow nested blocks that our create() knows how to pop
            allowed_nested = {
                'General','PlantPerformance','Tariffs','WaterSystem','StorageDispensing','Site',
                'DirectCAPEX','IndirectOwner','FixedOPEX'
            }
            filtered = {}
            for k, v in data.items():
                if k in allowed_top_level or k in allowed_nested or k == 'simulation_name':
                    filtered[k] = v
                # ignore any other keys (these are the numerous numeric input fields)
            data = filtered
            logger.info(f"Filtered data keys: {list(filtered.keys())}")
            logger.info(f"Filtered data: {filtered}")
        return super().to_internal_value(data)
