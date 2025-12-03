from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PemSimulationAPIView, SimulationListAPIView, PemSimulationResultsAPIView, PemSimulationOverviewAPIView, PemSimulationInputAPIView

urlpatterns = [
    path('pem/', PemSimulationAPIView.as_view(), name='pem-simulation'),
    path("list/", SimulationListAPIView.as_view(), name="simulation-list"),
    path("results/<int:simulation_id>/", PemSimulationResultsAPIView.as_view(), name="pemsimulation-results"),
    path("input/<int:simulation_id>/", PemSimulationInputAPIView.as_view(), name="pemsimulation-input"),
    path("overview/", PemSimulationOverviewAPIView.as_view(), name="pemsimulation-overview"),
]
