# accounts/serializers.py
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import ProductionMethod, ContactMessage

User = get_user_model()

class SignupSerializer(serializers.ModelSerializer):
    password1 = serializers.CharField(write_only=True, required=True, min_length=6)
    password2 = serializers.CharField(write_only=True, required=True, min_length=6)

    class Meta:
        model = User
        fields = (
            "first_name",
            "last_name",
            "email",
            "organization",
            "role",
            "scope_of_project",
            "location",
            "password1",
            "password2",
        )

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with that email already exists.")
        return value

    def validate(self, attrs):
        if attrs["password1"] != attrs["password2"]:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        pw = validated_data.pop("password1")
        validated_data.pop("password2", None)
        user = User(**validated_data)
        user.set_password(pw)
        # Ensure username sync (save() in model handles it)
        user.save()
        return user

class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'email', 'message', 'created_at']
class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "organization", "role", "scope_of_project", "location"]


class ProductionMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductionMethod
        fields = ["id", "name", "description", "base_efficiency", "base_cost", "simulation_type", "is_active"]
