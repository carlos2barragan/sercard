from decimal import Decimal
from rest_framework import serializers
from .models import Account, Transaction, ExchangeRate
from sercard.utils import DEPOSIT_MAX_COP, convert_amount


class AccountSerializer(serializers.ModelSerializer):
    currency = serializers.CharField(source='user.currency', read_only=True)

    class Meta:
        model = Account
        fields = ['balance', 'currency']


class TransactionSerializer(serializers.ModelSerializer):
    transaction_type_display = serializers.CharField(source='get_transaction_type_display', read_only=True)
    counterpart_name = serializers.SerializerMethodField()

    class Meta:
        model = Transaction
        fields = [
            'id', 'amount', 'original_amount', 'original_currency',
            'transaction_type', 'transaction_type_display',
            'status', 'description', 'counterpart_name', 'created_at',
        ]

    def get_counterpart_name(self, obj):
        if obj.counterpart:
            return obj.counterpart.name
        return None


class DepositSerializer(serializers.Serializer):
    DEPOSIT_TYPES = [
        ('DEPOSIT_ATM', 'Cajero Automático'),
        ('DEPOSIT_BANK', 'Consignación Bancaria'),
        ('DEPOSIT_DIRECT', 'Depósito Directo'),
    ]

    deposit_type = serializers.ChoiceField(choices=DEPOSIT_TYPES)
    amount = serializers.DecimalField(max_digits=15, decimal_places=2)
    # Campos opcionales según el tipo de depósito
    atm_code = serializers.CharField(required=False, allow_blank=True, max_length=20)
    bank_account_number = serializers.CharField(required=False, allow_blank=True, max_length=30)

    def validate(self, data):
        user = self.context['request'].user
        amount = data['amount']
        deposit_type = data['deposit_type']

        if amount <= 0:
            raise serializers.ValidationError({'amount': 'El monto debe ser mayor a 0.'})

        # Validar máximo según moneda del usuario
        if user.currency == 'COP':
            max_amount = DEPOSIT_MAX_COP
        else:
            rate = self._get_rate()
            max_amount = (DEPOSIT_MAX_COP / rate).quantize(Decimal('0.01'))

        if amount > max_amount:
            raise serializers.ValidationError({'amount': f'El monto máximo de depósito es {max_amount} {user.currency}.'})

        if deposit_type == 'DEPOSIT_ATM' and not data.get('atm_code'):
            raise serializers.ValidationError({'atm_code': 'El código de cajero es requerido.'})
        if deposit_type == 'DEPOSIT_BANK' and not data.get('bank_account_number'):
            raise serializers.ValidationError({'bank_account_number': 'El número de cuenta bancaria es requerido.'})

        return data

    def _get_rate(self):
        rate_obj = ExchangeRate.objects.order_by('-updated_at').first()
        if not rate_obj:
            raise serializers.ValidationError('No hay tasa de cambio configurada.')
        return rate_obj.cop_per_usd


class ExchangeRateSerializer(serializers.ModelSerializer):
    updated_by_name = serializers.CharField(source='updated_by.name', read_only=True)

    class Meta:
        model = ExchangeRate
        fields = ['id', 'cop_per_usd', 'updated_at', 'updated_by_name']
        read_only_fields = ['updated_at', 'updated_by_name']
