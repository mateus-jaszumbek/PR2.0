from rest_framework import permissions
from rest_framework import viewsets

from portalderepasse.contracts.api.accountabilities_serializers import (
    ContractAccountabilitySerializer,
)
from portalderepasse.contracts.models import ContractAccountability


class ContractAccountabilityViewSet(viewsets.ModelViewSet):
    queryset = ContractAccountability.objects.all().order_by("-date")
    serializer_class = ContractAccountabilitySerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["contract"]

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)

    def get_queryset(self):
        queryset = super().get_queryset()
        if not self.request.user.is_superuser:
            if hasattr(self.request.user, "membership"):
                queryset = queryset.filter(
                    contract__company=self.request.user.membership.company,
                )
        return queryset
