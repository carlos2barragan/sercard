from rest_framework import serializers
from .models import SupportTicket, TicketMessage


class TicketMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.name', read_only=True)
    is_staff = serializers.BooleanField(source='sender.is_staff', read_only=True)

    class Meta:
        model = TicketMessage
        fields = ['id', 'sender_name', 'is_staff', 'message', 'created_at']
        read_only_fields = ['sender_name', 'is_staff', 'created_at']


class SupportTicketSerializer(serializers.ModelSerializer):
    messages = TicketMessageSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = SupportTicket
        fields = ['id', 'subject', 'status', 'status_display', 'messages', 'created_at', 'updated_at']
        read_only_fields = ['status', 'created_at', 'updated_at']


class SupportTicketCreateSerializer(serializers.ModelSerializer):
    initial_message = serializers.CharField(write_only=True)

    class Meta:
        model = SupportTicket
        fields = ['subject', 'initial_message']

    def create(self, validated_data):
        initial_message = validated_data.pop('initial_message')
        user = self.context['request'].user
        ticket = SupportTicket.objects.create(user=user, **validated_data)
        TicketMessage.objects.create(ticket=ticket, sender=user, message=initial_message)
        return ticket


class TicketReplySerializer(serializers.Serializer):
    """Usado por usuario y agente de soporte para responder en un ticket."""
    message = serializers.CharField()

    def save(self, ticket, sender):
        TicketMessage.objects.create(
            ticket=ticket,
            sender=sender,
            message=self.validated_data['message'],
        )
        # Actualizar estado si un agente responde
        if sender.is_staff and ticket.status == 'OPEN':
            ticket.status = 'IN_PROGRESS'
            ticket.save(update_fields=['status'])


class TicketStatusUpdateSerializer(serializers.ModelSerializer):
    """Solo para el admin: actualizar estado del ticket."""
    class Meta:
        model = SupportTicket
        fields = ['status']
