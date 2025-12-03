from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions, generics
from .serializers import SignupSerializer, UserProfileSerializer, ProductionMethodSerializer, ContactMessageSerializer
from django.contrib.auth import get_user_model
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from google.oauth2 import id_token
from google.auth.transport import requests
from django.conf import settings
from django.db import models
from .models import ProductionMethod, ContactMessage



User = get_user_model()

class SignupView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            # create JWT tokens
            refresh = RefreshToken.for_user(user)
            return Response(
                {
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                    "user": UserProfileSerializer(user).data,
                },
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UpdateProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request):
        serializer = UserProfileSerializer(
            request.user, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)


class LoginView(TokenObtainPairView):
    pass

class GoogleLoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get("access_token")
        if not token:
            return Response({"error": "Missing access token"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Verify token with Google
            idinfo = id_token.verify_oauth2_token(
                token,
                requests.Request(),
                settings.GOOGLE_CLIENT_ID
            )

            email = idinfo.get("email")
            first_name = idinfo.get("given_name", "")
            last_name = idinfo.get("family_name", "")

            # Find or create user
            user,created= User.objects.get_or_create(
                email=email,
                defaults={
                    "first_name": first_name,
                    "last_name": last_name,
                    "username": email
                }
            )
            if created:
                user.set_password(email)
                user.save()

            # Check if profile is complete (all required fields filled)
            profile_complete = bool(
                user.organization and 
                user.role and 
                user.scope_of_project and 
                user.location
            )

            # Issue JWT tokens
            refresh = RefreshToken.for_user(user)
            return Response({
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "profile_complete": profile_complete,
                "user": UserProfileSerializer(user).data
            })

        except ValueError:
            return Response({"error": "Invalid token"}, status=status.HTTP_400_BAD_REQUEST)


class ProductionMethodListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        simulation_type = request.query_params.get('simulation_type')
        queryset = ProductionMethod.objects.filter(is_active=True)
        
        # Exclude GHCI methods from LCA simulations
        # GHCI methods are identified by names containing "GHCI" or simulation_type starting with "ghci"
        queryset = queryset.exclude(
            models.Q(name__icontains='GHCI') | 
            models.Q(simulation_type__startswith='ghci')
        )
        
        if simulation_type:
            queryset = queryset.filter(simulation_type=simulation_type)
        
        serializer = ProductionMethodSerializer(queryset, many=True)
        return Response(serializer.data)

    def post(self, request):
        """Create a new production method"""
        try:
            serializer = ProductionMethodSerializer(data=request.data)
            if serializer.is_valid():
                # Check if a method with the same simulation_type already exists
                simulation_type = serializer.validated_data.get('simulation_type')
                if ProductionMethod.objects.filter(simulation_type=simulation_type).exists():
                    return Response(
                        {"error": f"A production method with simulation type '{simulation_type}' already exists."}, 
                        status=status.HTTP_400_BAD_REQUEST
                    )
                
                serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response(
                {"error": f"Failed to create production method: {str(e)}"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class ContactMessageCreateView(generics.CreateAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [permissions.AllowAny]