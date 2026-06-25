import secrets
from datetime import timedelta
from django.utils import timezone
from django.contrib.auth import authenticate
from django.contrib.auth.hashers import make_password, check_password
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User, EmailVerificationToken, PasswordResetToken


class UserRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['name', 'email', 'password', 'document_type', 'document_number']

    def validate_document_number(self, value):
        if User.objects.filter(document_number=value).exists():
            raise serializers.ValidationError('Ya existe un usuario con este número de documento.')
        return value

    def create(self, validated_data):
        from accounts.models import Account
        from payments.models import PaymentKey

        user = User.objects.create_user(
            email=validated_data['email'],
            name=validated_data['name'],
            document_type=validated_data['document_type'],
            document_number=validated_data['document_number'],
            password=validated_data['password'],
            is_email_verified=True,
        )
        # Crear cuenta con saldo 0
        Account.objects.create(user=user)
        # Registrar alias del sistema como llave de pago
        PaymentKey.objects.create(
            user=user,
            key_value=user.system_alias,
            key_type='SYSTEM',
            is_system_generated=True,
        )
        # Generar token de verificación de email
        token = secrets.token_urlsafe(32)
        EmailVerificationToken.objects.create(
            user=user,
            token=token,
            expires_at=timezone.now() + timedelta(hours=24),
        )
        return user


class UserLoginSerializer(serializers.Serializer):
    # Acepta email o número de documento
    credential = serializers.CharField(label='Email o número de documento')
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        credential = data['credential']
        password = data['password']

        # Buscar por email o documento
        try:
            if '@' in credential:
                user = User.objects.get(email=credential)
            else:
                user = User.objects.get(document_number=credential)
        except User.DoesNotExist:
            raise serializers.ValidationError('Credenciales inválidas.')

        if not user.check_password(password):
            raise serializers.ValidationError('Credenciales inválidas.')
        if user.is_blocked:
            raise serializers.ValidationError('Tu cuenta ha sido bloqueada. Contacta soporte.')

        data['user'] = user
        return data

    def get_tokens(self, user):
        refresh = RefreshToken.for_user(user)
        return {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }


class PinLoginSerializer(serializers.Serializer):
    """Login alternativo con email/documento + PIN (solo si el usuario ya tiene PIN)."""
    credential = serializers.CharField(label='Email o número de documento')
    pin = serializers.CharField(write_only=True, min_length=4, max_length=4)

    def validate(self, data):
        credential = data['credential']

        try:
            if '@' in credential and '.' in credential:
                user = User.objects.get(email=credential)
            else:
                user = User.objects.get(document_number=credential)
        except User.DoesNotExist:
            raise serializers.ValidationError('Credenciales inválidas.')

        if not user.pin:
            raise serializers.ValidationError('No tienes un PIN configurado.')
        if not check_password(data['pin'], user.pin):
            raise serializers.ValidationError('PIN incorrecto.')
        if user.is_blocked:
            raise serializers.ValidationError('Tu cuenta ha sido bloqueada. Contacta soporte.')

        data['user'] = user
        return data


class PinSetupSerializer(serializers.Serializer):
    """Configura el PIN por primera vez (requerido antes de la primera transferencia)."""
    pin = serializers.CharField(min_length=4, max_length=4)
    confirm_pin = serializers.CharField(min_length=4, max_length=4)

    def validate_pin(self, value):
        if not value.isdigit():
            raise serializers.ValidationError('El PIN debe contener solo dígitos.')
        return value

    def validate(self, data):
        if data['pin'] != data['confirm_pin']:
            raise serializers.ValidationError('Los PINs no coinciden.')
        return data

    def save(self, user):
        user.pin = make_password(self.validated_data['pin'])
        user.save(update_fields=['pin'])


class EmailVerifySerializer(serializers.Serializer):
    token = serializers.CharField()

    def validate_token(self, value):
        try:
            token_obj = EmailVerificationToken.objects.get(token=value, is_used=False)
        except EmailVerificationToken.DoesNotExist:
            raise serializers.ValidationError('Token inválido o ya utilizado.')
        if token_obj.expires_at < timezone.now():
            raise serializers.ValidationError('El token ha expirado.')
        self.token_obj = token_obj
        return value

    def save(self):
        self.token_obj.is_used = True
        self.token_obj.save()
        self.token_obj.user.is_email_verified = True
        self.token_obj.user.save(update_fields=['is_email_verified'])


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        try:
            self.user = User.objects.get(email=value)
        except User.DoesNotExist:
            # No revelar si el email existe
            self.user = None
        return value

    def save(self):
        if self.user:
            token = secrets.token_urlsafe(32)
            PasswordResetToken.objects.create(
                user=self.user,
                token=token,
                expires_at=timezone.now() + timedelta(hours=2),
            )
            # TODO: enviar email con el token


class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.CharField()
    new_password = serializers.CharField(min_length=8, write_only=True)

    def validate_token(self, value):
        try:
            self.token_obj = PasswordResetToken.objects.get(token=value, is_used=False)
        except PasswordResetToken.DoesNotExist:
            raise serializers.ValidationError('Token inválido o ya utilizado.')
        if self.token_obj.expires_at < timezone.now():
            raise serializers.ValidationError('El token ha expirado.')
        return value

    def save(self):
        user = self.token_obj.user
        user.set_password(self.validated_data['new_password'])
        user.save(update_fields=['password'])
        self.token_obj.is_used = True
        self.token_obj.save()


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'name', 'email', 'document_type', 'document_number',
                  'currency', 'system_alias', 'is_email_verified', 'date_joined']
        read_only_fields = fields
