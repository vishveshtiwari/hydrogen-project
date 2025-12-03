# backend/urls.py
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),      # login
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/", include("accounts.urls")),  # signup + profile
    path("api/pemsimulation/", include("pemsimulation.urls")),
    path("api/alkalinesimulation/", include("alkalinesimulation.urls")),
    path("api/ghcisimulations/", include("ghcisimulations.urls")),
    path("api/costanalysis/", include("costanalysis.urls")),  # cost analysis
    path("api/solidoxidesimulations/", include("solidoxidesimulations.urls")),  # solid oxide simulations
    path("api/SolidOxidesimulation/", include("solidoxidesimulations.urls")),
]
