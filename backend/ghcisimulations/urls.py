from django.urls import path, include
from .views import (
    GHCIElectrolysisAPIView, 
    SimulationListAPIView, 
    GHCIElectrolysisResultsAPIView, 
    GHCIElectrolysisInputsAPIView,
    GHCIOverviewAPIView
)


urlpatterns = [
    path('simulation/', GHCIElectrolysisAPIView.as_view(), name='ghci-simulation'),
    path('simulation/list/', SimulationListAPIView.as_view(), name='ghci-simulation-list'),
    path('simulation/<int:simulation_id>/', GHCIElectrolysisInputsAPIView.as_view(), name='ghci-simulation-detail'),
    path('simulation/<int:simulation_id>/results/', GHCIElectrolysisResultsAPIView.as_view(), name='ghci-simulation-results'),
    path('simulation/<int:simulation_id>/inputs/', GHCIElectrolysisInputsAPIView.as_view(), name='ghci-simulation-inputs'),
    path('overview/', GHCIOverviewAPIView.as_view(), name='ghci-overview'),
]