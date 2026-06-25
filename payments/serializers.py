from decimal import Decimal
from django.contrib.auth.hashers import check_password
from rest_framework import serializers

from .models import PaymentKey
from accounts.models import ExchangeRate, Transaction
from sercard.utils import mask_name, convert_amount, TRANSFER_MIN_COP, TRANSFER_MAX_COP


class PaymentKeySerializer(serializers.ModelSerializer):
    key_type_display = serializers.CharField(source='get_key_type_display', read_only=True)

    class Meta:
        model = PaymentKey
        fields = ['id', 'key_value', 'key_type', 'key_type_display', 'is_system_generated', 'created_at']
        read_only_fields = ['is_system_generated', 'created_at']


class PaymentKeyCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentKey
        fields = ['key_value', 'key_type']

    def validate_key_type(self, value):
        if value == 'SYSTEM':
            raise serializers.ValidationError('No puedes registrar una llave de tipo sistema.')
        return value

    def validate_key_value(self, value):
        if PaymentKey.objects.filter(key_value=value).exists():
            raise serializers.ValidationError('Esta llave ya está registrada por otro usuario.')
        return value

    def validate(self, data):
        user = self.context['request'].user
        user_custom_keys = PaymentKey.objects.filter(user=user, is_system_generated=False).count()
        if user_custom_keys >= 2:
            raise serializers.ValidationError('Solo puedes registrar máximo 2 llaves adicionales.')
        return data

    def create(self, validated_data):
        return PaymentKey.objects.create(user=self.context['request'].user, **validated_data)


class RecipientLookupSerializer(serializers.Serializer):
    """Busca un destinatario por llave y retorna su nombre enmascarado."""
    key_value = serializers.CharField()

    def validate_key_value(self, value):
        try:
            key = PaymentKey.objects.select_related('user').get(key_value=value)
        except PaymentKey.DoesNotExist:
            raise serializers.ValidationError('No se encontró ningún usuario con esa llave.')

        if key.user == self.context['request'].user:
            raise serializers.ValidationError('No puedes transferirte a ti mismo.')

        if key.user.is_blocked:
            raise serializers.ValidationError('El destinatario no está disponible.')

        self.recipient = key.user
        return value

    def to_representation(self, instance):
        rate = self._get_rate()
        sender = self.context['request'].user
        return {
            'masked_name': mask_name(self.recipient.name),
            'system_alias': self.recipient.system_alias,
            'recipient_currency': self.recipient.currency,
            'sender_currency': sender.currency,
            'exchange_rate': rate.cop_per_usd if rate else None,
        }

    def _get_rate(self):
        return ExchangeRate.objects.order_by('-updated_at').first()


class TransferSerializer(serializers.Serializer):
    recipient_key = serializers.CharField()
    amount = serializers.DecimalField(max_digits=15, decimal_places=2)
    pin = serializers.CharField(write_only=True, min_length=4, max_length=4)

    def validate_pin(self, value):
        user = self.context['request'].user
        if not user.pin:
            raise serializers.ValidationError('Debes configurar tu PIN antes de transferir.')
        if not check_password(value, user.pin):
            raise serializers.ValidationError('PIN incorrecto.')
        return value

    def validate_recipient_key(self, value):
        try:
            key = PaymentKey.objects.select_related('user').get(key_value=value)
        except PaymentKey.DoesNotExist:
            raise serializers.ValidationError('Llave de destinatario no encontrada.')

        if key.user == self.context['request'].user:
            raise serializers.ValidationError('No puedes transferirte a ti mismo.')

        if key.user.is_blocked:
            raise serializers.ValidationError('El destinatario no está disponible.')

        self.recipient = key.user
        return value

    def validate(self, data):
        sender = self.context['request'].user
        amount = data['amount']
        rate_obj = ExchangeRate.objects.order_by('-updated_at').first()

        if not rate_obj:
            raise serializers.ValidationError('No hay tasa de cambio configurada. Contacta al administrador.')

        # Normalizar monto a COP para validar límites
        amount_in_cop = convert_amount(amount, sender.currency, 'COP', rate_obj.cop_per_usd)

        if amount_in_cop < TRANSFER_MIN_COP:
            raise serializers.ValidationError({'amount': f'El monto mínimo es {TRANSFER_MIN_COP} COP.'})
        if amount_in_cop > TRANSFER_MAX_COP:
            raise serializers.ValidationError({'amount': f'El monto máximo es {TRANSFER_MAX_COP} COP.'})

        # Verificar saldo suficiente
        if sender.account.balance < amount:
            raise serializers.ValidationError({'amount': 'Saldo insuficiente.'})

        data['rate_obj'] = rate_obj
        return data

    def save(self):
        from accounts.models import Account

        sender = self.context['request'].user
        recipient = self.recipient
        amount = self.validated_data['amount']
        rate_obj = self.validated_data['rate_obj']

        # Calcular monto recibido en la moneda del destinatario
        received_amount = convert_amount(amount, sender.currency, recipient.currency, rate_obj.cop_per_usd)
        is_cross_currency = sender.currency != recipient.currency

        # Descontar del sender
        sender.account.balance -= amount
        sender.account.save(update_fields=['balance'])

        # Acreditar al recipient
        recipient.account.balance += received_amount
        recipient.account.save(update_fields=['balance'])

        # Registro del sender (TRANSFER_OUT)
        Transaction.objects.create(
            user=sender,
            counterpart=recipient,
            amount=amount,
            original_amount=received_amount if is_cross_currency else None,
            original_currency=recipient.currency if is_cross_currency else None,
            exchange_rate_used=rate_obj.cop_per_usd if is_cross_currency else None,
            transaction_type='TRANSFER_OUT',
            status='COMPLETED',
            description=f'Transferencia a {recipient.system_alias}',
        )
        # Registro del recipient (TRANSFER_IN)
        Transaction.objects.create(
            user=recipient,
            counterpart=sender,
            amount=received_amount,
            original_amount=amount if is_cross_currency else None,
            original_currency=sender.currency if is_cross_currency else None,
            exchange_rate_used=rate_obj.cop_per_usd if is_cross_currency else None,
            transaction_type='TRANSFER_IN',
            status='COMPLETED',
            description=f'Transferencia de {sender.system_alias}',
        )
