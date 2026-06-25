from django.urls import path
from . import views

urlpatterns = [
    path('keys/', views.PaymentKeyListView.as_view(), name='payment-key-list'),
    path('keys/add/', views.PaymentKeyCreateView.as_view(), name='payment-key-create'),
    path('keys/<int:key_id>/delete/', views.PaymentKeyDeleteView.as_view(), name='payment-key-delete'),
    path('lookup/', views.RecipientLookupView.as_view(), name='recipient-lookup'),
    path('transfer/', views.TransferView.as_view(), name='transfer'),
]
