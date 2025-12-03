from django.urls import path
from .views import SignupView, UserProfileView, LoginView, GoogleLoginView, UpdateProfileView, ProductionMethodListView, ContactMessageCreateView   

urlpatterns = [
    path("signup/", SignupView.as_view(), name="signup"),
    path("users/me/", UserProfileView.as_view(), name="user-profile"),
    path('login/', LoginView.as_view(), name='login'),
    path('google-login/', GoogleLoginView.as_view(), name='google-login'),
    path("profile/", UpdateProfileView.as_view(), name="update-profile"),
    path("production-methods/", ProductionMethodListView.as_view(), name="production-methods"),
    path('contact/', ContactMessageCreateView.as_view(), name='contact-message-create'),
]
