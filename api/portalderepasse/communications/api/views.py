from django.contrib.auth import get_user_model
from django.db.models import ProtectedError
from django.utils.text import slugify
from django_filters import rest_framework as filters
from rest_framework import status
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import DestroyModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.mixins import UpdateModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from portalderepasse.communications.api.serializers import CommunicationSerializer
from portalderepasse.communications.api.serializers import CreateCommunicationSerializer
from portalderepasse.communications.api.serializers import UpdateCommunicationSerializer
from portalderepasse.communications.models import Communication
from portalderepasse.communications.validators import validate_communication_name


class CommunicationFilter(filters.FilterSet):
    module = filters.CharFilter(method="filter_module")

    class Meta:
        model = Communication
        fields = ["module"]

    def filter_module(self, queryset, name, value):
        if value in dict(Communication.MODULES):
            return queryset.filter(module=value)
        return queryset.none()


User = get_user_model()


class CommunicationViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    queryset = Communication.objects.all()
    permission_classes = [IsAuthenticated]
    filterset_class = CommunicationFilter

    def get_serializer_class(self):
        if self.action == "create":
            return CreateCommunicationSerializer
        if self.action in ["update", "partial_update"]:
            return UpdateCommunicationSerializer
        return CommunicationSerializer

    def get_queryset(self):
        if self.request.user.is_authenticated:
            queryset = Communication.objects.filter(
                company=self.request.user.membership.company,
            )
        else:
            queryset = Communication.objects.none()
        return queryset.order_by("position")

    def perform_create(self, serializer):
        company = self.request.user.membership.company
        validate_communication_name(serializer.validated_data, company)

        name = serializer.validated_data.get("name", "")
        code = slugify(name)
        return serializer.save(
            creator=self.request.user,
            company=company,
            code=code,
        )

    def perform_update(self, serializer):
        company = self.request.user.membership.company
        instance_id = self.get_object().id
        validate_communication_name(serializer.validated_data, company, instance_id)

        name = serializer.validated_data.get("name", "")
        code = slugify(name)
        return serializer.save(code=code)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            instance.workflow_stages.clear()
            self.perform_destroy(instance)
            return Response(status=status.HTTP_204_NO_CONTENT)
        except ProtectedError as e:
            related_objects = e.args[1]
            error_message = {
                "detail": f"Cannot delete this Communication because it is "
                f"referenced by other objects. Protected references: "
                f"{', '.join(str(obj) for obj in related_objects)}",
            }
            return Response(error_message, status=status.HTTP_409_CONFLICT)
