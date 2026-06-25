from django.urls import path
from . import views

urlpatterns = [
    path('tickets/', views.TicketListCreateView.as_view(), name='ticket-list-create'),
    path('tickets/<int:ticket_id>/', views.TicketDetailView.as_view(), name='ticket-detail'),
    path('tickets/<int:ticket_id>/reply/', views.TicketReplyView.as_view(), name='ticket-reply'),
    # Admin
    path('admin/tickets/', views.AdminTicketListView.as_view(), name='admin-ticket-list'),
    path('admin/tickets/<int:ticket_id>/status/', views.AdminTicketStatusView.as_view(), name='admin-ticket-status'),
]
