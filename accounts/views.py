from datetime import timedelta
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Account, Transaction, ExchangeRate
from .serializers import AccountSerializer, TransactionSerializer, DepositSerializer, ExchangeRateSerializer


class AccountBalanceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(AccountSerializer(request.user.account).data)


class DepositView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = DepositSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        user = request.user
        amount = serializer.validated_data['amount']
        deposit_type = serializer.validated_data['deposit_type']

        user.account.balance += amount
        user.account.save(update_fields=['balance'])

        Transaction.objects.create(
            user=user,
            amount=amount,
            transaction_type=deposit_type,
            status='COMPLETED',
            description=self._build_description(serializer.validated_data),
        )

        return Response({'detail': 'Depósito realizado.', 'new_balance': user.account.balance})

    def _build_description(self, data):
        if data['deposit_type'] == 'DEPOSIT_ATM':
            return f'Depósito cajero — código {data.get("atm_code", "")}'
        if data['deposit_type'] == 'DEPOSIT_BANK':
            return f'Consignación — cuenta {data.get("bank_account_number", "")}'
        return 'Depósito directo (simulación)'


class TransactionListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        period = request.query_params.get('period', 'today')
        user = request.user
        now = timezone.now()

        if period == '7days':
            since = now - timedelta(days=7)
            transactions = Transaction.objects.filter(user=user, created_at__gte=since)
        else:
            transactions = Transaction.objects.filter(user=user, created_at__date=now.date())

        return Response(TransactionSerializer(transactions, many=True).data)


class ExchangeRateView(APIView):
    """Tasa de cambio actual — pública para mostrar en la pantalla de transferencia."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        rate = ExchangeRate.objects.order_by('-updated_at').first()
        if not rate:
            return Response({'detail': 'Tasa de cambio no configurada.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(ExchangeRateSerializer(rate).data)


class AdminExchangeRateUpdateView(APIView):
    permission_classes = [IsAdminUser]

    def put(self, request):
        serializer = ExchangeRateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rate = ExchangeRate.objects.create(
            cop_per_usd=serializer.validated_data['cop_per_usd'],
            updated_by=request.user,
        )
        return Response(ExchangeRateSerializer(rate).data, status=status.HTTP_201_CREATED)
