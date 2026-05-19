from django.contrib.auth import get_user_model
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import OrderingFilter
from rest_framework.filters import SearchFilter
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import GenericViewSet

from portalderepasse.analysis.api.logs_serializers import AnalysisLogSerializer
from portalderepasse.analysis.api.logs_serializers import CreateAnalysisLogSerializer
from portalderepasse.analysis.models import AnalysisLog
from portalderepasse.communications.utils import send_module_step_communications

User = get_user_model()


class AnalysisLogViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    ListModelMixin,
    GenericViewSet,
):
    """
    ViewSet for managing AnalysisLog instances.
    Provides create, list, and retrieve operations for analysis logs.
    """

    queryset = AnalysisLog.objects.all()
    serializer_class = AnalysisLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["analysis", "type", "creator"]
    search_fields = ["reason", "note"]
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]

    def get_serializer_class(self):
        if self.action == "create":
            return CreateAnalysisLogSerializer
        return AnalysisLogSerializer

    def get_queryset(self):
        return (
            AnalysisLog.objects.filter(
                analysis__company=self.request.user.membership.company,
            )
            if self.request.user.is_authenticated
            else AnalysisLog.objects.none()
        )

    def perform_create(self, serializer):
        send_communications = serializer.validated_data.pop("send_communications")

        # Automatically set the creator to the current user
        analysis_log = serializer.save(creator=self.request.user)

        if analysis_log.type == "evolution" and send_communications:
            send_module_step_communications(analysis_log, "analysis")
