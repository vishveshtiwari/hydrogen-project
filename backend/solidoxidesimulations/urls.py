# backend/solidoxidesimulations/urls.py
from django.urls import path
from .views import (
    SolidOxideSimulationAPIView,      
    SimulationListAPIView,            
    SolidOxideResultsAPIView,         
    SolidOxideInputAPIView,           
    SolidOxideOverviewAPIView         
)

urlpatterns = [
    path("SolidOxide/", SolidOxideSimulationAPIView.as_view(), name="solidoxide-run"),
    path("list/", SimulationListAPIView.as_view(), name="solidoxide-list"),
    path("results/<int:simulation_id>/", SolidOxideResultsAPIView.as_view(), name="solidoxide-results"),
    path("input/<int:simulation_id>/", SolidOxideInputAPIView.as_view(), name="solidoxide-input"),
    path("overview/", SolidOxideOverviewAPIView.as_view(), name="solidoxide-overview"),
]