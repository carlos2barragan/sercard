from django.urls import path
from . import views

urlpatterns = [
    path('balance/', views.AccountBalanceView.as_view(), name='account-balance'),
    path('deposit/', views.DepositView.as_view(), name='deposit'),
    path('transactions/', views.TransactionListView.as_view(), name='transactions'),
    path('exchange-rate/', views.ExchangeRateView.as_view(), name='exchange-rate'),
    path('admin/exchange-rate/', views.AdminExchangeRateUpdateView.as_view(), name='admin-exchange-rate'),
]
