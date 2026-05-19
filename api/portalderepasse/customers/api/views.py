from django.contrib.auth import get_user_model
from django.db.models import ProtectedError
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import DestroyModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.mixins import UpdateModelMixin
from rest_framework.viewsets import GenericViewSet

from portalderepasse.customers.api.serializers import CustomerCreateSerializer
from portalderepasse.customers.api.serializers import CustomerListSerializer
from portalderepasse.customers.api.serializers import CustomerRetrieveSerializer
from portalderepasse.customers.api.serializers import CustomerSerializer
from portalderepasse.customers.api.serializers import CustomerUpdateSerializer
from portalderepasse.customers.filters import CustomerFilter
from portalderepasse.customers.models import Customer
from portalderepasse.dynamic_fields.formatters import normalize_dynamic_values
from portalderepasse.utils.pagination import StandardResultsSetPagination
from portalderepasse.utils.permissions import IsCompanyAdminOrHasDjangoPermission

User = get_user_model()


class CustomerViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer
    permission_classes = [IsCompanyAdminOrHasDjangoPermission]
    pagination_class = StandardResultsSetPagination
    filterset_class = CustomerFilter

    def get_queryset(self):
        return self.queryset.filter(company=self.request.user.membership.company)

    def get_serializer_class(self):
        if self.action == "list":
            return CustomerListSerializer
        if self.action == "retrieve":
            return CustomerRetrieveSerializer
        if self.action == "create":
            return CustomerCreateSerializer
        if self.action == "update":
            return CustomerUpdateSerializer
        return CustomerSerializer

    def perform_create(self, serializer):
        data = normalize_dynamic_values(serializer.validated_data)
        serializer.save(
            company=self.request.user.membership.company,
            creator=self.request.user,
            dynamic_values=data.get("dynamic_values"),
        )

    def perform_update(self, serializer):
        data = normalize_dynamic_values(serializer.validated_data)
        serializer.save(
            creator=self.request.user,
            dynamic_values=data.get("dynamic_values"),
        )

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError:
            raise serializers.ValidationError(
                {
                    "detail": _(
                        "Cannot delete customer{obj_name} "
                        "because it is referenced by a model.",
                    ).format(obj_name=" " + instance.name if instance.name else ""),
                },
            )
