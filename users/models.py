import random
import string
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.utils import timezone


class UserManager(BaseUserManager):
    def create_user(self, email, name, document_type, document_number, password=None, **extra_fields):
        if not email:
            raise ValueError('El email es obligatorio')
        email = self.normalize_email(email)
        user = self.model(
            email=email,
            name=name,
            document_type=document_type,
            document_number=document_number,
            **extra_fields
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, name, document_type, document_number, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, name, document_type, document_number, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    DOCUMENT_TYPES = [
        ('CC', 'Cédula Colombiana'),
        ('CE', 'Cédula de Extranjería'),
        ('PA', 'Pasaporte'),
    ]
    CURRENCIES = [
        ('COP', 'Peso Colombiano'),
        ('USD', 'Dólar Americano'),
    ]

    name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    document_type = models.CharField(max_length=2, choices=DOCUMENT_TYPES)
    document_number = models.CharField(max_length=30, unique=True)
    currency = models.CharField(max_length=3, choices=CURRENCIES, editable=False)
    system_alias = models.CharField(max_length=20, unique=True, editable=False)
    pin = models.CharField(max_length=128, null=True, blank=True)  # hashed
    is_email_verified = models.BooleanField(default=False)
    is_blocked = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    last_activity = models.DateTimeField(null=True, blank=True)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['name', 'document_type', 'document_number']

    def save(self, *args, **kwargs):
        self.currency = 'COP' if self.document_type == 'CC' else 'USD'
        if not self.system_alias:
            self.system_alias = self._generate_alias()
        super().save(*args, **kwargs)

    def _generate_alias(self):
        while True:
            suffix = ''.join(random.choices(string.ascii_lowercase + string.digits, k=6))
            alias = f'@{suffix}'
            if not User.objects.filter(system_alias=alias).exists():
                return alias

    def update_last_activity(self):
        self.last_activity = timezone.now()
        self.save(update_fields=['last_activity'])

    def __str__(self):
        return f'{self.name} ({self.email})'


class EmailVerificationToken(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='email_token')
    token = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)

    def __str__(self):
        return f'Token para {self.user.email}'


class PasswordResetToken(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='password_tokens')
    token = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)

    def __str__(self):
        return f'Reset token para {self.user.email}'
