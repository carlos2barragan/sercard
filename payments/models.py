from django.db import models
from django.conf import settings


class PaymentKey(models.Model):
    KEY_TYPES = [
        ('SYSTEM', 'Alias del Sistema'),
        ('PHONE', 'Número de Celular'),
        ('DOCUMENT', 'Documento'),
        ('CUSTOM', 'Alias Personalizado'),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='payment_keys')
    key_value = models.CharField(max_length=100, unique=True)
    key_type = models.CharField(max_length=10, choices=KEY_TYPES)
    is_system_generated = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Máximo 2 llaves no generadas por el sistema por usuario (validado en el serializer)
        ordering = ['-is_system_generated', 'created_at']

    def __str__(self):
        return f'{self.key_value} ({self.get_key_type_display()}) — {self.user.name}'
