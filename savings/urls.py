from django.urls import path
from . import views

urlpatterns = [
    path('', views.CajitaListCreateView.as_view(), name='cajita-list-create'),
    path('<int:cajita_id>/', views.CajitaDetailView.as_view(), name='cajita-detail'),
    path('<int:cajita_id>/deposit/', views.CajitaDepositView.as_view(), name='cajita-deposit'),
    path('<int:cajita_id>/withdraw/', views.CajitaWithdrawView.as_view(), name='cajita-withdraw'),
]
