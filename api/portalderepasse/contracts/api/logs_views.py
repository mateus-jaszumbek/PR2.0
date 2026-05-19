from django.contrib.auth import get_user_model
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import OrderingFilter
from rest_framework.filters import SearchFilter
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import GenericViewSet

from portalderepasse.communications.utils import send_module_step_communications
from portalderepasse.contracts.api.logs_serializers import ContractLogSerializer
from portalderepasse.contracts.api.logs_serializers import CreateContractLogSerializer
from portalderepasse.contracts.models import ContractLog

User = get_user_model()


class ContractLogViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    ListModelMixin,
    GenericViewSet,
):
    """
    ViewSet for managing ContractLog instances.
    Provides create, list, and retrieve operations for contract logs.
    """

    queryset = ContractLog.objects.all()
    serializer_class = ContractLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["contract", "type", "creator"]
    search_fields = ["reason", "note"]
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]

    def get_serializer_class(self):
        if self.action == "create":
            return CreateContractLogSerializer
        return ContractLogSerializer

    def get_queryset(self):
        return (
            ContractLog.objects.filter(
                contract__company=self.request.user.membership.company,
            )
            if self.request.user.is_authenticated
            else ContractLog.objects.none()
        )

    def perform_create(self, serializer):
        send_communications = serializer.validated_data.pop("send_communications")

        # Automatically set the creator to the current user
        contract_log = serializer.save(creator=self.request.user)

        if (contract_log.type == "evolution") and send_communications:
            send_module_step_communications(contract_log, "contract")
