from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import ProtectedError
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import DestroyModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.mixins import UpdateModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from portalderepasse.analysis.models import Analysis
from portalderepasse.contracts.models import Contract
from portalderepasse.contracts.models import ContractDynamicFieldValue
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.workflow.api.serializers import CreateWorkflowGroupSerializer
from portalderepasse.workflow.api.serializers import CreateWorkflowStageSerializer
from portalderepasse.workflow.api.serializers import UpdateWorkflowGroupSerializer
from portalderepasse.workflow.api.serializers import UpdateWorkflowStageSerializer
from portalderepasse.workflow.api.serializers import WorkflowGroupSerializer
from portalderepasse.workflow.api.serializers import WorkflowStageSerializer
from portalderepasse.workflow.filters import WorkflowGroupFilter
from portalderepasse.workflow.filters import WorkflowStageFilter
from portalderepasse.workflow.models import WorkflowGroup
from portalderepasse.workflow.models import WorkflowStage
from portalderepasse.workflow.validators import (
    validate_communications_belong_to_company,
)
from portalderepasse.workflow.validators import validate_workflow_group_unique
from portalderepasse.workflow.validators import validate_workflow_stage_unique

User = get_user_model()


class WorkflowGroupViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    queryset = WorkflowGroup.objects.all()
    permission_classes = [IsAuthenticated]
    filterset_class = WorkflowGroupFilter

    def get_serializer_class(self):
        if self.action == "create":
            return CreateWorkflowGroupSerializer
        if self.action in ["update", "partial_update"]:
            return UpdateWorkflowGroupSerializer
        return WorkflowGroupSerializer

    def get_queryset(self):
        if self.request.user.is_authenticated:
            queryset = WorkflowGroup.objects.filter(
                company=self.request.user.membership.company,
            )
        else:
            queryset = WorkflowGroup.objects.none()
        return queryset

    def perform_create(self, serializer):
        company = self.request.user.membership.company
        validate_workflow_group_unique(
            company=company,
            module=serializer.validated_data.get("module"),
            name=serializer.validated_data.get("name"),
        )
        return serializer.save(creator=self.request.user, company=company)

    def perform_update(self, serializer):
        company = self.request.user.membership.company
        obj = self.get_object()
        name = serializer.validated_data.get("name", obj.name)
        module = serializer.validated_data.get("module", obj.module)
        validate_workflow_group_unique(
            company=company,
            module=module,
            name=name,
            instance=obj,
        )
        return serializer.save(creator=self.request.user, company=company)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            self.perform_destroy(instance)
            return Response(status=status.HTTP_204_NO_CONTENT)
        except ProtectedError as e:
            related_objects = e.args[1]
            error_message = {
                "detail": f"Cannot delete this WorkflowGroup because it is referenced "
                f"by other objects. Protected references: "
                f"{', '.join(str(obj) for obj in related_objects)}",
            }
            return Response(error_message, status=status.HTTP_409_CONFLICT)

    @action(detail=False, methods=["get"])
    def analysis_metrics(self, request):
        if not self.request.query_params.get(
            "created_at__gt",
        ) or not self.request.query_params.get("created_at__lte"):
            raise ValidationError(
                "Missing query params created_at__gt or created_at__lte.",
            )

        analyses = Analysis.objects.filter(
            company=self.request.user.membership.company,
            created_at__gt=self.request.query_params["created_at__gt"],
            created_at__lte=self.request.query_params["created_at__lte"],
        )

        if self.request.query_params.get("city"):
            analyses = analyses.filter(
                dynamic_values__value__icontains=self.request.query_params["city"],
                dynamic_values__field__name="Cidade",
            )

        if self.request.query_params.get("responsible_user"):
            analyses = analyses.filter(
                responsible_users=self.request.query_params["responsible_user"],
            )

        if self.request.query_params.get("company_partner"):
            analyses = analyses.filter(
                company_partners=self.request.query_params["company_partner"],
            )

        last_analysis_stage = self.request.user.membership.company.last_analysis_stage
        if last_analysis_stage:
            in_last_stage_count = len(
                [a for a in analyses if a.current_stage == last_analysis_stage],
            )
        else:
            in_last_stage_count = None

        groups = WorkflowGroup.objects.filter(
            company=self.request.user.membership.company,
            module="analysis",
        )
        groups_data = []
        for group in groups:
            group_data = {
                "id": group.id,
                "code": group.code,
                "name": group.name,
                "position": group.position,
                "stages": [],
            }

            for stage in group.stages.all():
                stage_analyses = [
                    analysis for analysis in analyses if analysis.current_stage == stage
                ]

                within_deadline_count = len(
                    [
                        analysis
                        for analysis in stage_analyses
                        if analysis.current_deadline_at > timezone.now()
                    ],
                )

                stage_data = {
                    "id": stage.id,
                    "code": stage.code,
                    "name": stage.name,
                    "position": stage.position,
                    "total_count": len(stage_analyses),
                    "within_deadline_count": within_deadline_count,
                    "outstanding_balance_micros": 0,
                }

                group_data["stages"].append(stage_data)
            groups_data.append(group_data)

        responsible_users = []
        for user in self.request.user.membership.company.members.all():
            user_analyses = Analysis.objects.filter(
                created_at__gt=self.request.query_params["created_at__gt"],
                created_at__lte=self.request.query_params["created_at__lte"],
                responsibilities__user=user,
            )

            if self.request.query_params.get("city"):
                user_analyses = user_analyses.filter(
                    dynamic_values__value__icontains=self.request.query_params["city"],
                    dynamic_values__field__name="Cidade",
                )

            if self.request.query_params.get("company_partner"):
                user_analyses = user_analyses.filter(
                    company_partners=self.request.query_params["company_partner"],
                )

            if last_analysis_stage:
                user_in_last_stage_count = len(
                    [
                        analysis
                        for analysis in user_analyses
                        if analysis.current_stage == last_analysis_stage
                    ],
                )
            else:
                user_in_last_stage_count = None

            responsible_user_data = {
                "id": user.id,
                "name": user.name,
                "avatar": user.avatar.url if user.avatar else None,
                "total_count": user_analyses.count(),
                "in_last_stage_count": user_in_last_stage_count,
            }

            responsible_users.append(responsible_user_data)

        data = {
            "groups": groups_data,
            "responsible_users": responsible_users,
            "total_count": analyses.count(),
            "in_last_stage_count": in_last_stage_count,
        }

        return Response(data=data)

    @action(detail=False, methods=["get"])
    def contract_metrics(self, request):
        if not self.request.query_params.get(
            "created_at__gt",
        ) or not self.request.query_params.get("created_at__lte"):
            raise ValidationError(
                "Missing query params created_at__gt or created_at__lte.",
            )

        responsible_user_param = self.request.query_params.get("responsible_user")

        contracts_base = Contract.objects.filter(
            company=self.request.user.membership.company,
            created_at__gt=self.request.query_params["created_at__gt"],
            created_at__lte=self.request.query_params["created_at__lte"],
        )

        if self.request.query_params.get("city"):
            contracts_base = contracts_base.filter(
                dynamic_values__value__icontains=self.request.query_params["city"],
                dynamic_values__field__name="Cidade",
            )

        if self.request.query_params.get("company_partner"):
            contracts_base = contracts_base.filter(
                company_partners=self.request.query_params["company_partner"],
            )

        contracts = contracts_base
        if responsible_user_param:
            contracts = contracts.filter(responsible_users=responsible_user_param)

        contracts_base = contracts_base.prefetch_related("contract_logs")
        contracts = contracts.prefetch_related("contract_logs")

        try:
            outstanding_balance_field = DynamicField.objects.get(
                company=self.request.user.membership.company,
                module="contracts",
                name="Saldo devedor",
            )
        except DynamicField.DoesNotExist:
            outstanding_balance_field = None

        last_contracts_stage = self.request.user.membership.company.last_contracts_stage
        in_last_stage_count = None
        if last_contracts_stage:
            in_last_stage_count = len(
                [
                    contract
                    for contract in contracts
                    if contract.current_stage == last_contracts_stage
                ],
            )

        groups = WorkflowGroup.objects.filter(
            company=self.request.user.membership.company,
            module="contracts",
        )
        groups_data = []
        for group in groups:
            group_data = {
                "id": group.id,
                "code": group.code,
                "name": group.name,
                "position": group.position,
                "stages": [],
            }

            for stage in group.stages.all():
                stage_contracts = [
                    contract
                    for contract in contracts
                    if contract.current_stage == stage
                ]

                within_deadline_count = 0
                outstanding_balance_micros = 0
                for contract in stage_contracts:
                    if contract.current_deadline_at > timezone.now():
                        within_deadline_count += 1

                    if outstanding_balance_field:
                        try:
                            value = ContractDynamicFieldValue.objects.get(
                                contract=contract,
                                field=outstanding_balance_field,
                            )

                            if value:
                                outstanding_balance_micros += int(value.value)
                        except ContractDynamicFieldValue.DoesNotExist:
                            pass

                stage_data = {
                    "id": stage.id,
                    "code": stage.code,
                    "name": stage.name,
                    "position": stage.position,
                    "total_count": len(stage_contracts),
                    "within_deadline_count": within_deadline_count,
                    "outstanding_balance_micros": outstanding_balance_micros,
                }

                group_data["stages"].append(stage_data)
            groups_data.append(group_data)

        responsible_user = []
        for user in self.request.user.membership.company.members.all():
            user_contracts = contracts_base.filter(responsibilities__user=user)

            if last_contracts_stage:
                user_in_last_stage_count = 0
                for contract in user_contracts:
                    if contract.current_stage == last_contracts_stage:
                        user_in_last_stage_count += 1
            else:
                user_in_last_stage_count = None

            responsible_user_data = {
                "id": user.id,
                "name": user.name,
                "avatar": user.avatar.url if user.avatar else None,
                "total_count": user_contracts.count(),
                "in_last_stage_count": user_in_last_stage_count,
            }

            responsible_user.append(responsible_user_data)

        data = {
            "groups": groups_data,
            "responsible_users": responsible_user,
            "total_count": contracts.count(),
            "in_last_stage_count": in_last_stage_count,
        }

        return Response(data=data)


class WorkflowStageViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    queryset = WorkflowStage.objects.all()
    permission_classes = [IsAuthenticated]
    filterset_class = WorkflowStageFilter

    def get_serializer_class(self):
        if self.action == "create":
            return CreateWorkflowStageSerializer
        if self.action in ["update", "partial_update"]:
            return UpdateWorkflowStageSerializer
        return WorkflowStageSerializer

    def get_queryset(self):
        if self.request.user.is_authenticated:
            queryset = WorkflowStage.objects.filter(
                company=self.request.user.membership.company,
            )
        else:
            queryset = WorkflowStage.objects.none()
        return queryset

    def perform_create(self, serializer):
        company = self.request.user.membership.company
        validate_communications_belong_to_company(
            self.request.user,
            serializer.validated_data.get("communications"),
        )
        validate_workflow_stage_unique(
            company=company,
            module=serializer.validated_data.get("module"),
            name=serializer.validated_data.get("name"),
        )
        return serializer.save(creator=self.request.user, company=company)

    def perform_update(self, serializer):
        company = self.request.user.membership.company
        obj = self.get_object()
        validate_communications_belong_to_company(
            self.request.user,
            serializer.validated_data.get("communications"),
        )
        name = serializer.validated_data.get("name", obj.name)
        module = serializer.validated_data.get("module", obj.module)
        validate_workflow_stage_unique(
            company=company,
            module=module,
            name=name,
            instance=obj,
        )
        return serializer.save(creator=self.request.user, company=company)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            instance.communications.clear()
            self.perform_destroy(instance)
            return Response(status=status.HTTP_204_NO_CONTENT)
        except ProtectedError as e:
            related_objects = e.args[1]
            error_message = {
                "detail": f"Cannot delete this WorkflowStage because it is referenced"
                f" by other objects. Protected references: "
                f"{', '.join(str(obj) for obj in related_objects)}",
            }
            return Response(error_message, status=status.HTTP_409_CONFLICT)
