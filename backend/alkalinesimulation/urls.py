from django.urls import path
from .views import AlkalineSimulationAPIView, SimulationListAPIView, AlkalineSimulationResultsAPIView, AlkalineSimulationOverviewAPIView, AlkalineSimulationInputAPIView

urlpatterns = [
    path('alkaline/', AlkalineSimulationAPIView.as_view(), name='alkaline-simulation'),
    path("list/", SimulationListAPIView.as_view(), name="simulation-list"),
    path("results/<int:simulation_id>/", AlkalineSimulationResultsAPIView.as_view(), name="alkalinesimulation-results"),
    path("input/<int:simulation_id>/", AlkalineSimulationInputAPIView.as_view(), name="alkalinesimulation-input"),
    path("overview/", AlkalineSimulationOverviewAPIView.as_view(), name="alkalinesimulation-overview"),
]
