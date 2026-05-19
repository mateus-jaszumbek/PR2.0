import io
import smtplib
import zipfile

from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.http import HttpResponse
from django.template.loader import get_template
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.filters import OrderingFilter
from rest_framework.filters import SearchFilter
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import DestroyModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.mixins import UpdateModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from portalderepasse.contracts.api.serializers import ContractApplicationSerializer
from portalderepasse.contracts.api.serializers import ContractAttachmentSerializer
from portalderepasse.contracts.api.serializers import ContractCreateSerializer
from portalderepasse.contracts.api.serializers import ContractExportSerializer
from portalderepasse.contracts.api.serializers import ContractPartnershipSerializer
from portalderepasse.contracts.api.serializers import ContractResponsibilitySerializer
from portalderepasse.contracts.api.serializers import ContractRetrieveSerializer
from portalderepasse.contracts.api.serializers import ContractSerializer
from portalderepasse.contracts.api.serializers import ContractUpdateSerializer
from portalderepasse.contracts.filters import ContractFilter
from portalderepasse.contracts.models import Contract
from portalderepasse.contracts.models import ContractApplication
from portalderepasse.contracts.models import ContractAttachment
from portalderepasse.contracts.models import ContractPartnership
from portalderepasse.contracts.models import ContractResponsibility
from portalderepasse.contracts.services.export import build_csv
from portalderepasse.contracts.validators import validate_columns_name
from portalderepasse.documents.utils import get_latest_documents_queryset
from portalderepasse.dynamic_fields.formatters import normalize_dynamic_values
from portalderepasse.dynamic_fields.formatters import remove_punctuation
from portalderepasse.plans.validators import validate_subscription_contract_quota_count
from portalderepasse.plans.validators import validate_subscription_storage_usage_quota
from portalderepasse.utils.pagination import StandardResultsSetPagination
from portalderepasse.utils.permissions import HasContractExportPermission
from portalderepasse.utils.permissions import IsCompanyAdminOrHasDjangoPermission
from portalderepasse.utils.permissions import KeyInQueryParamsPermission
from portalderepasse.utils.permissions import (
    UsersCompanySubscriptionHasContractModuleAvailable,
)

User = get_user_model()


class ContractViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    """
    List / retrieve contracts for the caller's company and create new ones
    with nested applications, responsibilities and partnerships.
    """

    queryset = Contract.objects.all()
    serializer_class = ContractSerializer
    pagination_class = StandardResultsSetPagination
    filterset_class = ContractFilter

    def get_serializer_class(self):
        if self.action == "create":
            return ContractCreateSerializer
        if self.action in ["update", "partial_update"]:
            return ContractUpdateSerializer
        if self.action == "retrieve":
            return ContractRetrieveSerializer
        if self.action == "send_customer_portal_access":
            return ContractRetrieveSerializer
        return ContractSerializer

    def get_permissions(self):
        if self.action == "retrieve":
            permission_classes = [
                (
                    IsCompanyAdminOrHasDjangoPermission
                    & UsersCompanySubscriptionHasContractModuleAvailable
                )
                | KeyInQueryParamsPermission,
            ]
        elif self.action == "export":
            permission_classes = [
                (
                    IsCompanyAdminOrHasDjangoPermission
                    & UsersCompanySubscriptionHasContractModuleAvailable
                    & HasContractExportPermission
                )
                | KeyInQueryParamsPermission,
            ]
        else:
            permission_classes = [
                IsCompanyAdminOrHasDjangoPermission
                & UsersCompanySubscriptionHasContractModuleAvailable,
            ]
        return [permission() for permission in permission_classes]

    def create(self, request, *args, **kwargs):
        validate_subscription_contract_quota_count(
            company=request.user.membership.company,
        )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = normalize_dynamic_values(serializer.validated_data)
        new_contract = serializer.save(
            company=self.request.user.membership.company,
            creator=self.request.user,
            dynamic_values=data.get("dynamic_values"),
        )
        output_serializer = ContractSerializer(new_contract)
        headers = self.get_success_headers(output_serializer.data)
        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED,
            headers=headers,
        )

    def perform_update(self, serializer):
        data = normalize_dynamic_values(serializer.validated_data)
        serializer.save(
            creator=self.request.user,
            dynamic_values=data.get("dynamic_values"),
        )

    @action(detail=True, methods=["post"])
    def download_documents(self, request, pk=None):
        contract = (
            self.get_queryset().prefetch_related("documents", "customers").get(pk=pk)
        )
        added_files = 0

        documents_zip = io.BytesIO()
        with zipfile.ZipFile(documents_zip, "w", zipfile.ZIP_DEFLATED) as zipf:
            for document in get_latest_documents_queryset(contract.documents).all():
                group_name = (
                    remove_punctuation(document.dynamic_field.group.name)
                    if document.dynamic_field.group
                    else None
                )

                document_key = (
                    f"{group_name}/{remove_punctuation(document.dynamic_field.name)}"
                    if group_name
                    else remove_punctuation(document.dynamic_field.name)
                )

                with document.file.open("rb") as f:
                    file_extension = f.name.split("/")[-1].split(".")[-1]
                    filename = f"{document_key}.{file_extension}"
                    zipf.writestr(filename, f.read())
                    added_files += 1

            for customer in contract.customers.all():
                for customer_document in get_latest_documents_queryset(
                    customer.documents.filter(
                        dynamic_field__group__name="Documentos pessoais",
                    ),
                ):
                    group_name = (
                        f"{remove_punctuation(customer_document.dynamic_field.group.name)}/"
                        f"{remove_punctuation(customer.name)}"
                    )
                    document_key = (
                        f"{group_name}/"
                        f"{remove_punctuation(customer_document.dynamic_field.name)}"
                    )

                    with customer_document.file.open("rb") as f:
                        file_extension = f.name.split("/")[-1].split(".")[-1]
                        filename = f"{document_key}.{file_extension}"
                        zipf.writestr(filename, f.read())
                        added_files += 1

        if added_files == 0:
            return Response(
                {"detail": _("Nenhum arquivo encontrado.")},
                status=status.HTTP_400_BAD_REQUEST,
            )

        documents_zip.seek(0)
        response = HttpResponse(documents_zip, content_type="application/zip")
        response["Content-Disposition"] = (
            f'attachment; filename="contract_{contract.number}_documents.zip"'
        )
        return response

    @action(detail=True, methods=["post"])
    def download_attachments(self, request, pk=None):
        contract = (
            self.get_queryset()
            .prefetch_related("documents", "customers", "attachments")
            .get(pk=pk)
        )
        added_files = 0

        documents_zip = io.BytesIO()

        with zipfile.ZipFile(documents_zip, "w", zipfile.ZIP_DEFLATED) as zipf:
            for attachment in contract.attachments.all():
                with attachment.file.open("rb") as f:
                    file_extension = f.name.split("/")[-1].split(".")[-1]
                    filename = f"{remove_punctuation(attachment.name)}.{file_extension}"
                    zipf.writestr(filename, f.read())
                    added_files += 1

            for document in get_latest_documents_queryset(contract.documents).all():
                group_name = (
                    remove_punctuation(document.dynamic_field.group.name)
                    if document.dynamic_field.group
                    else None
                )
                document_key = (
                    f"{group_name}/{remove_punctuation(document.dynamic_field.name)}"
                    if group_name
                    else remove_punctuation(document.dynamic_field.name)
                )
                with document.file.open("rb") as f:
                    file_extension = f.name.split("/")[-1].split(".")[-1]
                    filename = f"{document_key}.{file_extension}"
                    zipf.writestr(filename, f.read())
                    added_files += 1

            for customer in contract.customers.all():
                for customer_document in get_latest_documents_queryset(
                    customer.documents.filter(
                        dynamic_field__group__name="Documentos pessoais",
                    ),
                ):
                    group_name = (
                        f"{remove_punctuation(customer_document.dynamic_field.group.name)}/"
                        f"{remove_punctuation(customer.name)}"
                    )

                    document_key = (
                        f"{group_name}/"
                        f"{remove_punctuation(customer_document.dynamic_field.name)}"
                    )

                    with customer_document.file.open("rb") as f:
                        file_extension = f.name.split("/")[-1].split(".")[-1]
                        filename = f"{document_key}.{file_extension}"
                        zipf.writestr(filename, f.read())
                        added_files += 1

        if added_files == 0:
            return Response(
                {"detail": _("Nenhum arquivo encontrado.")},
                status=status.HTTP_400_BAD_REQUEST,
            )

        documents_zip.seek(0)
        response = HttpResponse(documents_zip, content_type="application/zip")
        response["Content-Disposition"] = (
            f'attachment; filename="contract_{contract.number}_attachments.zip"'
        )
        return response

    @action(detail=True, methods=["post"])
    def send_customer_portal_access(self, request, *args, **kwargs):
        contract = self.get_object()

        context = {
            "url": contract.customer_portal_access_url,
        }

        message = render_to_string(
            "emails/customer_portal/access_customer_portal.txt",
            context,
        )
        html_message = get_template(
            "emails/customer_portal/access_customer_portal.html",
        ).render(context)

        customers = contract.customers.all()

        recipient_list = [customer.email for customer in customers if customer.email]

        missing_email_customers = [
            customer for customer in customers if not customer.email
        ]

        if missing_email_customers:
            raise ValidationError(
                {"detail": _("Não há email cadastrado para o(s) cliente(s).")},
            )

        if recipient_list:
            try:
                send_mail(
                    subject=_("Customer portal"),
                    recipient_list=recipient_list,
                    fail_silently=False,
                    message=message,
                    from_email=None,
                    html_message=html_message,
                )
            except smtplib.SMTPException:
                # TODO: Check with team : Add logic here to deal with smtp exception
                pass

        serializer = self.get_serializer(contract)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=["post"])
    def export(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())

        data = ContractSerializer(queryset, many=True).data

        serializer = ContractExportSerializer(data=request.data)
        if not serializer.is_valid():
            raise ValidationError(serializer.errors)

        validate_columns_name(
            serializer.validated_data["dynamics_field_names"],
            request.user.membership.company,
        )

        csv_content = build_csv(
            data,
            serializer.validated_data,
            request.user.membership.company,
        )

        response = HttpResponse(csv_content, content_type="text/csv")
        response["Content-Disposition"] = (
            f"attachment; "
            f'filename="analysis_export_{timezone.now().date().isoformat()}.csv"'
        )
        return response


class ContractAttachmentViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    queryset = ContractAttachment.objects.all()
    serializer_class = ContractAttachmentSerializer
    filterset_fields = ["contract"]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ContractAttachment.objects.filter(
            contract__company=self.request.user.membership.company,
        )

    def perform_create(self, serializer):
        validate_subscription_storage_usage_quota(
            company=self.request.user.membership.company,
            new_file_size_megabytes=serializer.validated_data["file"].size / 1000000,
        )
        serializer.save()


class ContractResponsibilityViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing ContractResponsibility instances.
    Provides CRUD operations for contract responsibilities.
    """

    queryset = ContractResponsibility.objects.all()
    serializer_class = ContractResponsibilitySerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["contract", "user", "creator"]
    search_fields = ["user__username", "contract__id"]
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]

    def perform_create(self, serializer):
        # Automatically set the creator to the current user
        serializer.save(creator=self.request.user)


class ContractPartnershipViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing ContractPartnership instances.
    Provides CRUD operations for contract partnerships.
    """

    queryset = ContractPartnership.objects.all()
    serializer_class = ContractPartnershipSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["contract", "company_partner", "creator"]
    search_fields = ["company_partner__name", "contract__id"]
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]

    def perform_create(self, serializer):
        # Automatically set the creator to the current user
        serializer.save(creator=self.request.user)


class ContractApplicationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing ContractApplication instances.
    Provides CRUD operations for contract applications.
    """

    queryset = ContractApplication.objects.all()
    serializer_class = ContractApplicationSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["contract", "customer", "creator"]
    search_fields = ["customer__name", "contract__id"]
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]

    def perform_create(self, serializer):
        # Automatically set the creator to the current user
        serializer.save(creator=self.request.user)
