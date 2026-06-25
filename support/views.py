from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import SupportTicket
from .serializers import (
    SupportTicketSerializer, SupportTicketCreateSerializer,
    TicketReplySerializer, TicketStatusUpdateSerializer,
)


class TicketListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        tickets = request.user.tickets.all()
        return Response(SupportTicketSerializer(tickets, many=True).data)

    def post(self, request):
        serializer = SupportTicketCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        ticket = serializer.save()
        return Response(SupportTicketSerializer(ticket).data, status=status.HTTP_201_CREATED)


class TicketDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, ticket_id):
        try:
            if request.user.is_staff:
                return SupportTicket.objects.get(id=ticket_id)
            return SupportTicket.objects.get(id=ticket_id, user=request.user)
        except SupportTicket.DoesNotExist:
            return None

    def get(self, request, ticket_id):
        ticket = self.get_object(request, ticket_id)
        if not ticket:
            return Response({'detail': 'Ticket no encontrado.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(SupportTicketSerializer(ticket).data)


class TicketReplyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, ticket_id):
        try:
            if request.user.is_staff:
                ticket = SupportTicket.objects.get(id=ticket_id)
            else:
                ticket = SupportTicket.objects.get(id=ticket_id, user=request.user)
        except SupportTicket.DoesNotExist:
            return Response({'detail': 'Ticket no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

        if ticket.status == 'CLOSED':
            return Response({'detail': 'El ticket está cerrado.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = TicketReplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(ticket=ticket, sender=request.user)
        return Response({'detail': 'Respuesta enviada.'})


# ── Admin ─────────────────────────────────────────────────────────────────────

class AdminTicketListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        status_filter = request.query_params.get('status')
        tickets = SupportTicket.objects.all()
        if status_filter:
            tickets = tickets.filter(status=status_filter.upper())
        return Response(SupportTicketSerializer(tickets, many=True).data)


class AdminTicketStatusView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, ticket_id):
        try:
            ticket = SupportTicket.objects.get(id=ticket_id)
        except SupportTicket.DoesNotExist:
            return Response({'detail': 'Ticket no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = TicketStatusUpdateSerializer(ticket, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(SupportTicketSerializer(ticket).data)
