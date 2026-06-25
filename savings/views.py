from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Cajita
from .serializers import CajitaSerializer, CajitaCreateSerializer, CajitaDepositSerializer, CajitaWithdrawSerializer


class CajitaListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cajitas = request.user.cajitas.all()
        return Response(CajitaSerializer(cajitas, many=True).data)

    def post(self, request):
        serializer = CajitaCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        cajita = serializer.save()
        return Response(CajitaSerializer(cajita).data, status=status.HTTP_201_CREATED)


class CajitaDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, cajita_id):
        try:
            return Cajita.objects.get(id=cajita_id, user=request.user)
        except Cajita.DoesNotExist:
            return None

    def get(self, request, cajita_id):
        cajita = self.get_object(request, cajita_id)
        if not cajita:
            return Response({'detail': 'Cajita no encontrada.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(CajitaSerializer(cajita).data)

    def delete(self, request, cajita_id):
        cajita = self.get_object(request, cajita_id)
        if not cajita:
            return Response({'detail': 'Cajita no encontrada.'}, status=status.HTTP_404_NOT_FOUND)

        # Devolver saldo al usuario antes de eliminar
        if cajita.balance > 0:
            from accounts.models import Transaction
            request.user.account.balance += cajita.balance
            request.user.account.save(update_fields=['balance'])
            Transaction.objects.create(
                user=request.user,
                amount=cajita.balance,
                transaction_type='CAJITA_OUT',
                status='COMPLETED',
                description=f'Cierre cajita "{cajita.name}"',
            )

        cajita.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CajitaDepositView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, cajita_id):
        try:
            cajita = Cajita.objects.get(id=cajita_id, user=request.user)
        except Cajita.DoesNotExist:
            return Response({'detail': 'Cajita no encontrada.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = CajitaDepositSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save(cajita)
        return Response({'detail': 'Depósito realizado.', 'new_balance': cajita.balance})


class CajitaWithdrawView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, cajita_id):
        try:
            cajita = Cajita.objects.get(id=cajita_id, user=request.user)
        except Cajita.DoesNotExist:
            return Response({'detail': 'Cajita no encontrada.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = CajitaWithdrawSerializer(
            data=request.data,
            context={'request': request, 'cajita': cajita},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(cajita)
        return Response({'detail': 'Retiro realizado.', 'new_balance': cajita.balance})
