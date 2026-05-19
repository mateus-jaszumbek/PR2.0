from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from rest_framework import status
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import DestroyModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from portalderepasse.documents.api.serializers import DocumentCreateSerializer
from portalderepasse.documents.api.serializers import DocumentSerializer
from portalderepasse.documents.models import Document
from portalderepasse.documents.validators import validate_objs_key_belongs_to_company
from portalderepasse.plans.validators import validate_subscription_storage_usage_quota

User = get_user_model()


class DocumentViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    queryset = Document.objects.all()
    serializer_class = DocumentSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        if self.request.user.is_authenticated:
            if self.request.user.is_seller or self.request.user.is_staff:
                return Document.objects.all()
            return Document.objects.filter(
                company=self.request.user.membership.company,
            )
        return Document.objects.none()

    def get_serializer_class(self):
        if self.action == "create":
            return DocumentCreateSerializer
        return DocumentSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        if not request.user.is_authenticated and not request.query_params.get("key"):
            raise PermissionError("You do not have permission.")

        if not request.user.is_authenticated and request.query_params.get("key"):
            content_type = ContentType.objects.get(
                model=serializer.validated_data["model"],
            )
            model = content_type.model_class()
            obj = model.objects.get(id=serializer.validated_data["object_id"])

            validate_objs_key_belongs_to_company(
                company=obj.company,
                key=request.query_params["key"],
            )

            company = obj.company
        else:
            company = request.user.membership.company

        validate_subscription_storage_usage_quota(
            company=company,
            new_file_size_megabytes=serializer.validated_data["file"].size / 1000000,
        )

        document = serializer.save(
            company=company,
            creator=self.request.user if self.request.user.is_authenticated else None,
        )

        return Response(
            DocumentSerializer(document).data,
            status=status.HTTP_201_CREATED,
        )
