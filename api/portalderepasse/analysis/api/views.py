import io
import smtplib
import zipfile

from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from django.core.files.base import ContentFile
from django.core.mail import send_mail
from django.db.models import Q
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

from portalderepasse.analysis.api.serializers import AnalysisApplicationSerializer
from portalderepasse.analysis.api.serializers import AnalysisAttachmentSerializer
from portalderepasse.analysis.api.serializers import AnalysisCreateSerializer
from portalderepasse.analysis.api.serializers import AnalysisExportSerializer
from portalderepasse.analysis.api.serializers import AnalysisMigrateSerializer
from portalderepasse.analysis.api.serializers import AnalysisPartnershipSerializer
from portalderepasse.analysis.api.serializers import AnalysisResponsibilitySerializer
from portalderepasse.analysis.api.serializers import AnalysisRetrieveSerializer
from portalderepasse.analysis.api.serializers import AnalysisSerializer
from portalderepasse.analysis.api.serializers import AnalysisUpdateSerializer
from portalderepasse.analysis.filters import AnalysisFilter
from portalderepasse.analysis.models import Analysis
from portalderepasse.analysis.models import AnalysisApplication
from portalderepasse.analysis.models import AnalysisAttachment
from portalderepasse.analysis.models import AnalysisLog
from portalderepasse.analysis.models import AnalysisPartnership
from portalderepasse.analysis.models import AnalysisResponsibility
from portalderepasse.analysis.services.export import build_csv
from portalderepasse.analysis.validators import MigrateValidator
from portalderepasse.analysis.validators import validate_columns_name
from portalderepasse.contracts.api.serializers import ContractRetrieveSerializer
from portalderepasse.contracts.models import Contract
from portalderepasse.contracts.models import ContractApplication
from portalderepasse.contracts.models import ContractAttachment
from portalderepasse.contracts.models import ContractDynamicFieldValue
from portalderepasse.contracts.models import ContractPartnership
from portalderepasse.contracts.models import ContractResponsibility
from portalderepasse.documents.models import Document
from portalderepasse.documents.utils import get_latest_documents_queryset
from portalderepasse.dynamic_fields.formatters import normalize_dynamic_values
from portalderepasse.dynamic_fields.formatters import remove_punctuation
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.plans.validators import validate_subscription_storage_usage_quota
from portalderepasse.utils.pagination import StandardResultsSetPagination
from portalderepasse.utils.permissions import HasAnalysisExportPermission
from portalderepasse.utils.permissions import IsCompanyAdminOrHasDjangoPermission
from portalderepasse.utils.permissions import KeyInQueryParamsPermission
from portalderepasse.utils.permissions import (
    UsersCompanySubscriptionHasAnalysisModuleAvailable,
)
from portalderepasse.utils.permissions import (
    UsersCompanySubscriptionHasContractModuleAvailable,
)
from portalderepasse.workflow.models import WorkflowStage

User = get_user_model()


class AnalysisViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    """
    List / retrieve analyses for the caller's company and create new ones
    with nested applications, responsibilities and partnerships.
    """

    queryset = Analysis.objects.all()
    serializer_class = AnalysisSerializer
    pagination_class = StandardResultsSetPagination
    filterset_class = AnalysisFilter

    def get_serializer_class(self):
        if self.action == "create":
            return AnalysisCreateSerializer
        if self.action in ["update", "partial_update"]:
            return AnalysisUpdateSerializer
        if self.action == "retrieve":
            return AnalysisRetrieveSerializer
        if self.action == "migrate":
            return AnalysisMigrateSerializer
        if self.action == "send_customer_portal_access":
            return AnalysisRetrieveSerializer
        return AnalysisSerializer

    def get_permissions(self):
        if self.action == "retrieve":
            permission_classes = [
                (
                    IsCompanyAdminOrHasDjangoPermission
                    & UsersCompanySubscriptionHasAnalysisModuleAvailable
                )
                | KeyInQueryParamsPermission,
            ]
        elif self.action == "export":
            permission_classes = [
                (
                    IsCompanyAdminOrHasDjangoPermission
                    & UsersCompanySubscriptionHasAnalysisModuleAvailable
                    & HasAnalysisExportPermission
                )
                | KeyInQueryParamsPermission,
            ]
        elif self.action == "migrate":
            permission_classes = [
                IsCompanyAdminOrHasDjangoPermission
                & UsersCompanySubscriptionHasAnalysisModuleAvailable
                & UsersCompanySubscriptionHasContractModuleAvailable,
            ]
        else:
            permission_classes = [
                IsCompanyAdminOrHasDjangoPermission
                & UsersCompanySubscriptionHasAnalysisModuleAvailable,
            ]
        return [permission() for permission in permission_classes]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = normalize_dynamic_values(serializer.validated_data)
        new_analysis = serializer.save(
            company=self.request.user.membership.company,
            creator=self.request.user,
            dynamic_values=data.get("dynamic_values"),
        )
        output_serializer = AnalysisSerializer(new_analysis)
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
    def migrate(self, request, *args, **kwargs):
        analysis = self.get_object()

        validator = MigrateValidator(analysis)
        validator.validate()

        contract = Contract.objects.create(
            company=analysis.company,
            creator=self.request.user,
        )

        for analysis_required_field in analysis.required_dynamic_fields.all():
            required_field = DynamicField.objects.filter(
                name=analysis_required_field.name,
                module=DynamicField.CONTRACTS,
                company=analysis.company,
                is_active=True,
            )
            if required_field:
                contract.required_dynamic_fields.add(required_field.first())

        for analysis_unrequired_field in analysis.unrequired_dynamic_fields.all():
            unrequired_field = DynamicField.objects.filter(
                name=analysis_unrequired_field.name,
                module=DynamicField.CONTRACTS,
                company=analysis.company,
                is_active=True,
            )
            if unrequired_field:
                contract.unrequired_dynamic_fields.add(unrequired_field.first())

        contract.save()

        contract_dynamic_fields = DynamicField.objects.filter(
            module=DynamicField.CONTRACTS,
            company=analysis.company,
            is_active=True,
        )

        # Dynamic fields values
        analysis_dynamic_values = analysis.dynamic_values.all()
        for contract_field in contract_dynamic_fields.filter(~Q(type="document")):
            analysis_value = next(
                (
                    analysis_value
                    for analysis_value in analysis_dynamic_values
                    if analysis_value.field.name == contract_field.name
                ),
                None,
            )

            if analysis_value:
                ContractDynamicFieldValue.objects.create(
                    contract=contract,
                    field=contract_field,
                    value=analysis_value.value,
                    creator=self.request.user,
                )

        # Dynamic fields documents
        for contract_field in contract_dynamic_fields.filter(type="document"):
            try:
                analysis_document_field = DynamicField.objects.get(
                    name=contract_field.name,
                    module=DynamicField.ANALYSIS,
                    company=analysis.company,
                    is_active=True,
                )

                document = get_latest_documents_queryset(analysis.documents).get(
                    content_type=ContentType.objects.get(model="analysis"),
                    object_id=analysis.id,
                    dynamic_field=analysis_document_field,
                )

                with document.file.open("rb") as f:
                    content = f.read()

                Document.objects.create(
                    file=ContentFile(content, name=document.file.name),
                    company=contract.company,
                    creator=self.request.user,
                    content_type=ContentType.objects.get(model="contract"),
                    object_id=contract.id,
                    dynamic_field=contract_field,
                )
            except Document.DoesNotExist:
                pass
            except DynamicField.DoesNotExist:
                pass

        # Customers
        for analysis_application in analysis.applications.all():
            ContractApplication.objects.create(
                contract=contract,
                customer=analysis_application.customer,
                creator=self.request.user,
            )

        # Users
        for analysis_responsible_user in analysis.responsible_users.all():
            ContractResponsibility.objects.create(
                contract=contract,
                user=analysis_responsible_user,
                creator=self.request.user,
            )

        for attachment in analysis.attachments.all():
            with attachment.file.open("rb") as f:
                content = f.read()

            ContractAttachment.objects.create(
                name=attachment.name,
                file=ContentFile(content, name=attachment.file.name),
                contract=contract,
            )

        # Companies
        for analysis_partner in analysis.partnerships.all():
            partnership = ContractPartnership.objects.create(
                contract=contract,
                company_partner=analysis_partner.company_partner,
                creator=self.request.user,
            )

            partnership.responsible_contacts.set(
                analysis_partner.responsible_contacts.all(),
            )

        # Create a migration stage in analysis
        migration_stage = WorkflowStage.objects.get(
            company=self.request.user.membership.company,
            code="migrated",
        )

        AnalysisLog.objects.create(
            analysis=analysis,
            from_stage=analysis.current_stage,
            to_stage=migration_stage,
            type="evolution",
            creator=self.request.user,
        )

        # Update migration information in analysis
        analysis.contract = contract
        analysis.was_migrated_by = self.request.user
        analysis.was_migrated_at = timezone.now()
        analysis.save()

        return Response(
            ContractRetrieveSerializer(contract).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"])
    def send_customer_portal_access(self, request, *args, **kwargs):
        analysis = self.get_object()

        context = {
            "url": analysis.customer_portal_access_url,
        }

        message = render_to_string(
            "emails/customer_portal/access_customer_portal.txt",
            context,
        )
        html_message = get_template(
            "emails/customer_portal/access_customer_portal.html",
        ).render(context)

        customers = analysis.customers.all()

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

        serializer = self.get_serializer(analysis)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=["post"])
    def export(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())

        data = AnalysisSerializer(queryset, many=True).data

        serializer = AnalysisExportSerializer(data=request.data)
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

    @action(detail=True, methods=["post"])
    def download_documents(self, request, pk=None):
        analysis = (
            self.get_queryset().prefetch_related("documents", "customers").get(pk=pk)
        )
        added_files = 0

        documents_zip = io.BytesIO()
        with zipfile.ZipFile(documents_zip, "w", zipfile.ZIP_DEFLATED) as zipf:
            for document in get_latest_documents_queryset(analysis.documents).all():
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

            for customer in analysis.customers.all():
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
            f'attachment; filename="analysis_{analysis.number}_documents.zip"'
        )
        return response

    @action(detail=True, methods=["post"])
    def download_attachments(self, request, pk=None):
        analysis = (
            self.get_queryset()
            .prefetch_related("documents", "customers", "attachments")
            .get(pk=pk)
        )
        added_files = 0

        documents_zip = io.BytesIO()

        with zipfile.ZipFile(documents_zip, "w", zipfile.ZIP_DEFLATED) as zipf:
            for attachment in analysis.attachments.all():
                with attachment.file.open("rb") as f:
                    file_extension = f.name.split("/")[-1].split(".")[-1]
                    filename = f"{remove_punctuation(attachment.name)}.{file_extension}"
                    zipf.writestr(filename, f.read())
                    added_files += 1

            for document in get_latest_documents_queryset(analysis.documents).all():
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

            for customer in analysis.customers.all():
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
            f'attachment; filename="analysis_{analysis.number}_attachments.zip"'
        )
        return response


class AnalysisAttachmentViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    queryset = AnalysisAttachment.objects.all()
    serializer_class = AnalysisAttachmentSerializer
    filterset_fields = ["analysis"]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return AnalysisAttachment.objects.filter(
            analysis__company=self.request.user.membership.company,
        )

    def perform_create(self, serializer):
        validate_subscription_storage_usage_quota(
            company=self.request.user.membership.company,
            new_file_size_megabytes=serializer.validated_data["file"].size / 1000000,
        )
        serializer.save()


class AnalysisResponsibilityViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing AnalysisResponsibility instances.
    Provides CRUD operations for analysis responsibilities.
    """

    queryset = AnalysisResponsibility.objects.all()
    serializer_class = AnalysisResponsibilitySerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["analysis", "user", "creator"]
    search_fields = ["user__username", "analysis__id"]
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]

    def perform_create(self, serializer):
        # Automatically set the creator to the current user
        serializer.save(creator=self.request.user)


class AnalysisPartnershipViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing AnalysisPartnership instances.
    Provides CRUD operations for analysis partnerships.
    """

    queryset = AnalysisPartnership.objects.all()
    serializer_class = AnalysisPartnershipSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["analysis", "company_partner", "creator"]
    search_fields = ["company_partner__name", "analysis__id"]
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]

    def perform_create(self, serializer):
        # Automatically set the creator to the current user
        serializer.save(creator=self.request.user)


class AnalysisApplicationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing AnalysisApplication instances.
    Provides CRUD operations for analysis applications.
    """

    queryset = AnalysisApplication.objects.all()
    serializer_class = AnalysisApplicationSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["analysis", "customer", "creator"]
    search_fields = ["customer__name", "analysis__id"]
    ordering_fields = ["created_at", "updated_at"]
    ordering = ["-created_at"]

    def perform_create(self, serializer):
        # Automatically set the creator to the current user
        serializer.save(creator=self.request.user)
