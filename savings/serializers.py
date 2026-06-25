from rest_framework import serializers
from .models import Cajita
from accounts.models import Transaction


class CajitaSerializer(serializers.ModelSerializer):
    currency = serializers.CharField(source='user.currency', read_only=True)

    class Meta:
        model = Cajita
        fields = ['id', 'name', 'balance', 'currency', 'created_at', 'last_interest_date']
        read_only_fields = ['balance', 'created_at', 'last_interest_date']


class CajitaCreateSerializer(serializers.ModelSerializer):
    initial_amount = serializers.DecimalField(max_digits=15, decimal_places=2, min_value=0)

    class Meta:
        model = Cajita
        fields = ['name', 'initial_amount']

    def validate_initial_amount(self, value):
        user = self.context['request'].user
        if value > 0 and user.account.balance < value:
            raise serializers.ValidationError('Saldo insuficiente para el depósito inicial.')
        return value

    def create(self, validated_data):
        initial_amount = validated_data.pop('initial_amount', 0)
        user = self.context['request'].user
        cajita = Cajita.objects.create(user=user, balance=initial_amount, **validated_data)

        if initial_amount > 0:
            user.account.balance -= initial_amount
            user.account.save(update_fields=['balance'])
            Transaction.objects.create(
                user=user,
                amount=initial_amount,
                transaction_type='CAJITA_IN',
                status='COMPLETED',
                description=f'Depósito inicial cajita "{cajita.name}"',
                cajita=cajita,
            )

        return cajita


class CajitaDepositSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=15, decimal_places=2, min_value=0)

    def validate_amount(self, value):
        user = self.context['request'].user
        if user.account.balance < value:
            raise serializers.ValidationError('Saldo insuficiente.')
        return value

    def save(self, cajita):
        user = self.context['request'].user
        amount = self.validated_data['amount']

        cajita.balance += amount
        cajita.save(update_fields=['balance'])

        user.account.balance -= amount
        user.account.save(update_fields=['balance'])

        Transaction.objects.create(
            user=user,
            amount=amount,
            transaction_type='CAJITA_IN',
            status='COMPLETED',
            description=f'Depósito a cajita "{cajita.name}"',
            cajita=cajita,
        )


class CajitaWithdrawSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=15, decimal_places=2, min_value=0)

    def validate_amount(self, value):
        cajita = self.context['cajita']
        if cajita.balance < value:
            raise serializers.ValidationError('La cajita no tiene saldo suficiente.')
        return value

    def save(self, cajita):
        user = self.context['request'].user
        amount = self.validated_data['amount']

        cajita.balance -= amount
        cajita.save(update_fields=['balance'])

        user.account.balance += amount
        user.account.save(update_fields=['balance'])

        Transaction.objects.create(
            user=user,
            amount=amount,
            transaction_type='CAJITA_OUT',
            status='COMPLETED',
            description=f'Retiro de cajita "{cajita.name}"',
            cajita=cajita,
        )
