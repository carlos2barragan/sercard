from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    # Auth
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('login/pin/', views.PinLoginView.as_view(), name='login-pin'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('verify-email/', views.EmailVerifyView.as_view(), name='verify-email'),
    path('password-reset/', views.PasswordResetRequestView.as_view(), name='password-reset-request'),
    path('password-reset/confirm/', views.PasswordResetConfirmView.as_view(), name='password-reset-confirm'),
    # User
    path('profile/', views.UserProfileView.as_view(), name='profile'),
    path('pin/setup/', views.PinSetupView.as_view(), name='pin-setup'),
    path('dashboard/', views.DashboardView.as_view(), name='dashboard'),
    # Admin
    path('admin/users/', views.AdminUserListView.as_view(), name='admin-user-list'),
    path('admin/users/<int:user_id>/block/', views.AdminUserBlockView.as_view(), name='admin-user-block'),
    path('admin/users/<int:user_id>/report/', views.AdminUserReportView.as_view(), name='admin-user-report'),
    path('admin/traceability/', views.AdminTraceabilityView.as_view(), name='admin-traceability'),
]
