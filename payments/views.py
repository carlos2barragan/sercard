from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import PaymentKey
from .serializers import (
    PaymentKeySerializer, PaymentKeyCreateSerializer,
    RecipientLookupSerializer, TransferSerializer,
)
from users.models import User


class PaymentKeyListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        keys = request.user.payment_keys.all()
        return Response(PaymentKeySerializer(keys, many=True).data)


class PaymentKeyCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PaymentKeyCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        key = serializer.save()
        return Response(PaymentKeySerializer(key).data, status=status.HTTP_201_CREATED)


class PaymentKeyDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, key_id):
        try:
            key = PaymentKey.objects.get(id=key_id, user=request.user)
        except PaymentKey.DoesNotExist:
            return Response({'detail': 'Llave no encontrada.'}, status=status.HTTP_404_NOT_FOUND)

        if key.is_system_generated:
            return Response(
                {'detail': 'No puedes eliminar el alias del sistema.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        key.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RecipientLookupView(APIView):
    """Busca un destinatario por llave antes de iniciar la transferencia."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = RecipientLookupSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        return Response(serializer.to_representation(None))


class TransferView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Si el usuario no tiene PIN, redirigir al setup
        if not request.user.pin:
            return Response(
                {
                    'detail': 'Debes configurar tu PIN antes de realizar transferencias.',
                    'requires_pin_setup': True,
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = TransferSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'detail': 'Transferencia realizada exitosamente.'})
