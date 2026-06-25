from datetime import timedelta
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from .serializers import (
    UserRegisterSerializer, UserLoginSerializer, PinLoginSerializer,
    PinSetupSerializer, EmailVerifySerializer, PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer, UserProfileSerializer,
)
from accounts.models import Transaction
from accounts.serializers import AccountSerializer, TransactionSerializer
from payments.models import PaymentKey
from payments.serializers import PaymentKeySerializer
from savings.serializers import CajitaSerializer


# ── Auth ──────────────────────────────────────────────────────────────────────

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UserRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {'detail': 'Registro exitoso. Revisa tu email para verificar tu cuenta.'},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UserLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        tokens = serializer.get_tokens(user)
        return Response(tokens)


class PinLoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PinLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        refresh = RefreshToken.for_user(user)
        return Response({
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        })


class EmailVerifyView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = EmailVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'detail': 'Email verificado correctamente.'})


class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'detail': 'Si el email existe, recibirás un enlace de recuperación.'})


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'detail': 'Contraseña actualizada correctamente.'})


class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)


class PinSetupView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.pin:
            return Response(
                {'detail': 'Ya tienes un PIN configurado.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = PinSetupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(request.user)
        return Response({'detail': 'PIN configurado correctamente.'})


# ── Dashboard ─────────────────────────────────────────────────────────────────

class DashboardView(APIView):
    """Retorna todo lo necesario para el dashboard en una sola llamada."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        today = timezone.now().date()

        recent_transactions = Transaction.objects.filter(
            user=user,
            created_at__date=today,
        ).order_by('-created_at')

        return Response({
            'account': AccountSerializer(user.account).data,
            'payment_keys': PaymentKeySerializer(user.payment_keys.all(), many=True).data,
            'cajitas': CajitaSerializer(user.cajitas.all(), many=True).data,
            'recent_transactions': TransactionSerializer(recent_transactions, many=True).data,
        })


# ── Admin ─────────────────────────────────────────────────────────────────────

class AdminUserListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        users = User.objects.filter(is_staff=False).order_by('-date_joined')
        return Response(UserProfileSerializer(users, many=True).data)


class AdminUserBlockView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, user_id):
        try:
            user = User.objects.get(id=user_id, is_staff=False)
        except User.DoesNotExist:
            return Response({'detail': 'Usuario no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

        user.is_blocked = not user.is_blocked
        user.save(update_fields=['is_blocked'])
        state = 'bloqueado' if user.is_blocked else 'desbloqueado'
        return Response({'detail': f'Usuario {state} correctamente.', 'is_blocked': user.is_blocked})


class AdminUserReportView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, user_id):
        try:
            user = User.objects.get(id=user_id, is_staff=False)
        except User.DoesNotExist:
            return Response({'detail': 'Usuario no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

        return Response({
            'profile': UserProfileSerializer(user).data,
            'account': AccountSerializer(user.account).data,
            'payment_keys': PaymentKeySerializer(user.payment_keys.all(), many=True).data,
            'cajitas': CajitaSerializer(user.cajitas.all(), many=True).data,
            'transactions': TransactionSerializer(
                Transaction.objects.filter(user=user).order_by('-created_at'), many=True
            ).data,
        })


class AdminTraceabilityView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        now = timezone.now()
        threshold_30d = now - timedelta(days=30)
        threshold_online = now - timedelta(minutes=15)

        base_qs = User.objects.filter(is_staff=False)
        return Response({
            'total_users': base_qs.count(),
            'active_last_30_days': base_qs.filter(last_activity__gte=threshold_30d).count(),
            'online_now': base_qs.filter(last_activity__gte=threshold_online).count(),
            'inactive_over_30_days': base_qs.filter(last_activity__lt=threshold_30d).count(),
        })
