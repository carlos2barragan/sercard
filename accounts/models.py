from django.db import models
from django.conf import settings


class Account(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='account')
    balance = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Cuenta de {self.user.name} — {self.balance} {self.user.currency}'


class ExchangeRate(models.Model):
    # Tasa de cambio: cuántos COP equivalen a 1 USD
    cop_per_usd = models.DecimalField(max_digits=10, decimal_places=2)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='exchange_rate_updates'
    )

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f'1 USD = {self.cop_per_usd} COP (actualizado {self.updated_at:%Y-%m-%d})'


class Transaction(models.Model):
    TYPES = [
        ('TRANSFER_OUT', 'Transferencia Enviada'),
        ('TRANSFER_IN', 'Transferencia Recibida'),
        ('DEPOSIT_ATM', 'Depósito Cajero'),
        ('DEPOSIT_BANK', 'Consignación Bancaria'),
        ('DEPOSIT_DIRECT', 'Depósito Directo'),
        ('CAJITA_IN', 'Depósito a Cajita'),
        ('CAJITA_OUT', 'Retiro de Cajita'),
        ('CAJITA_INTEREST', 'Interés Cajita'),
    ]
    STATUS = [
        ('PENDING', 'Pendiente'),
        ('COMPLETED', 'Completado'),
        ('FAILED', 'Fallido'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='transactions'
    )
    # La otra parte en transferencias (nulo en depósitos)
    counterpart = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='counterpart_transactions'
    )
    amount = models.DecimalField(max_digits=15, decimal_places=2)
    # Campos para conversión de moneda
    original_amount = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    original_currency = models.CharField(max_length=3, null=True, blank=True)
    exchange_rate_used = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    transaction_type = models.CharField(max_length=20, choices=TYPES)
    status = models.CharField(max_length=10, choices=STATUS, default='COMPLETED')
    description = models.CharField(max_length=255, blank=True)
    cajita = models.ForeignKey(
        'savings.Cajita',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='transactions'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.get_transaction_type_display()} — {self.amount} ({self.user.name})'
