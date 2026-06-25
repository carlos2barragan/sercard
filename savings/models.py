from django.db import models
from django.conf import settings
from django.utils import timezone

DAILY_INTEREST_RATE = 0.008  # 0.8%


class Cajita(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='cajitas')
    name = models.CharField(max_length=100)
    balance = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    last_interest_date = models.DateField(default=timezone.now)

    def apply_daily_interest(self):
        """Llamado por el cron job diario. Aplica 0.8% al saldo actual."""
        from accounts.models import Transaction
        interest = self.balance * DAILY_INTEREST_RATE
        self.balance += interest
        self.last_interest_date = timezone.now().date()
        self.save(update_fields=['balance', 'last_interest_date'])
        Transaction.objects.create(
            user=self.user,
            amount=interest,
            transaction_type='CAJITA_INTEREST',
            status='COMPLETED',
            description=f'Interés diario cajita "{self.name}"',
            cajita=self,
        )

    def __str__(self):
        return f'Cajita "{self.name}" — {self.user.name} ({self.balance})'
