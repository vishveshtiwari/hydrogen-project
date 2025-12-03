from django.urls import path, include
from .views import CostAnalysisView, CostAnalysisResultsView, CostAnalysisOverviewView

urlpatterns = [
    path('simulation/', CostAnalysisView.as_view(), name='cost-analysis'),
    path('simulation/<int:simulation_id>/', CostAnalysisView.as_view(), name='cost-analysis-detail'),
    path('results/<int:simulation_id>/', CostAnalysisResultsView.as_view(), name='cost-analysis-results'),
    path('overview/', CostAnalysisOverviewView.as_view(), name='cost-analysis-overview'),
]