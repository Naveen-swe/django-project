from django.urls import path

from . import views

urlpatterns = [
    path('getotp/', views.get_otp_view, name='get-otp'),
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    path('profile/', views.profile_view, name='profile'),
    path('dashboard/', views.dashboard_view, name='dashboard'),
]
