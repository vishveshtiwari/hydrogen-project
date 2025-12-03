from rest_framework import serializers
from .models import (
    Simulation, SolidOxideInput, EmissionResults, ProductionMethod,
    EnergyGridMix, EnergySourceMix, WaterSourceEmission, HeatSource
)

class SolidOxideInputSerializer(serializers.ModelSerializer):
    class Meta:
        model = SolidOxideInput
        fields = "__all__"
        extra_kwargs = {"simulation": {"read_only": True}}

class EmissionResultsSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmissionResults
        fields = "__all__"

class EnergyGridMixSerializer(serializers.ModelSerializer):
    class Meta:
        model = EnergyGridMix
        fields = "__all__"

class EnergySourceMixSerializer(serializers.ModelSerializer):
    class Meta:
        model = EnergySourceMix
        fields = "__all__"
        extra_kwargs = {"simulation": {"read_only": True}}

    def validate(self, data):
        total = (
            data.get("grid", 0)
            + data.get("biomass", 0)
            + data.get("coal", 0)
            + data.get("hydroelectric", 0)
            + data.get("natural_gas", 0)
            + data.get("nuclear", 0)
            + data.get("oil", 0)
            + data.get("solar", 0)
            + data.get("wind", 0)
        )
        if total != 100:
            raise serializers.ValidationError(
                {"energy_source_mix": f"Total percentage must equal 100%. Current: {total}%"}
            )
        return data

class WaterSourceEmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = WaterSourceEmission
        fields = "__all__"

class HeatSourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = HeatSource
        fields = "__all__"

class SimulationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Simulation
        fields = ["id", "simulation_number", "created_at", "name"]

class SolidOxideSimulationSerializer(serializers.ModelSerializer):
    simulation_number = serializers.IntegerField(read_only=True)
    method = serializers.PrimaryKeyRelatedField(queryset=ProductionMethod.objects.all())
    solidoxide_input = SolidOxideInputSerializer(required=False)
    class Meta:
        model = Simulation
        fields = "__all__"
        extra_kwargs = {
            "user": {"read_only": True},
            "method": {"read_only": True},
            "name": {"required": False},
        }

    def create(self, validated_data):
        user = self.context['request'].user
        method = validated_data.pop('method')
        input_data = validated_data.pop('solidoxide_input', None)
        last_sim = Simulation.objects.filter(user=user).order_by('-simulation_number').first()
        next_number = 1 if not last_sim else last_sim.simulation_number + 1
        simulation = Simulation.objects.create(user=user, method=method, simulation_number=next_number, **validated_data)
        if input_data:
            SolidOxideInput.objects.create(simulation=simulation, **input_data)
        return simulation
