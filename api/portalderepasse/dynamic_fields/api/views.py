from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import F
from django.db.models import Max
from django.db.models import ProtectedError
from django.db.models import Q
from django.utils.translation import gettext_lazy as _
from django_filters import rest_framework as filters
from rest_framework import serializers
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.mixins import CreateModelMixin
from rest_framework.mixins import DestroyModelMixin
from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.mixins import UpdateModelMixin
from rest_framework.permissions import AllowAny
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from portalderepasse.dynamic_fields.api.serializers import (
    BulkUpdateDynamicFieldGroupSerializer,
)
from portalderepasse.dynamic_fields.api.serializers import (
    BulkUpdateDynamicFieldSerializer,
)
from portalderepasse.dynamic_fields.api.serializers import (
    BulkUpdateDynamicFieldTabSerializer,
)
from portalderepasse.dynamic_fields.api.serializers import (
    CreateDynamicFieldGroupSerializer,
)
from portalderepasse.dynamic_fields.api.serializers import CreateDynamicFieldSerializer
from portalderepasse.dynamic_fields.api.serializers import (
    CreateDynamicFieldTabSerializer,
)
from portalderepasse.dynamic_fields.api.serializers import DynamicFieldGroupSerializer
from portalderepasse.dynamic_fields.api.serializers import DynamicFieldSerializer
from portalderepasse.dynamic_fields.api.serializers import DynamicFieldTabSerializer
from portalderepasse.dynamic_fields.api.serializers import (
    UpdateDynamicFieldGroupSerializer,
)
from portalderepasse.dynamic_fields.api.serializers import UpdateDynamicFieldSerializer
from portalderepasse.dynamic_fields.api.serializers import (
    UpdateDynamicFieldTabSerializer,
)
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.dynamic_fields.models import DynamicFieldGroup
from portalderepasse.dynamic_fields.models import DynamicFieldTab


class DynamicFieldTabFilter(filters.FilterSet):
    module = filters.CharFilter(method="filter_module")

    class Meta:
        model = DynamicFieldTab
        fields = ["module"]

    def filter_module(self, queryset, name, value):
        if value in dict(DynamicFieldTab.MODULES):
            return queryset.filter(module=value)
        return queryset.none()


class DynamicFieldGroupFilter(filters.FilterSet):
    module = filters.CharFilter(method="filter_module")

    class Meta:
        model = DynamicFieldGroup
        fields = ["module"]

    def filter_module(self, queryset, name, value):
        if value in dict(DynamicFieldGroup.MODULES):
            return queryset.filter(module=value)
        return queryset.none()


class DynamicFieldFilter(filters.FilterSet):
    module = filters.CharFilter(method="filter_module")

    class Meta:
        model = DynamicField
        fields = ["module", "is_list_display"]

    def filter_module(self, queryset, name, value):
        if value in dict(DynamicField.MODULES):
            return queryset.filter(module=value)
        return queryset.none()


# ViewSets
User = get_user_model()


class DynamicFieldTabViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    """ViewSet for DynamicFieldTab"""

    queryset = DynamicFieldTab.objects.all()
    serializer_class = DynamicFieldTabSerializer
    permission_classes = [AllowAny]
    filterset_class = DynamicFieldTabFilter

    def get_serializer_class(self):
        if self.action == "create":
            return CreateDynamicFieldTabSerializer
        if self.action in ["update", "partial_update"]:
            return UpdateDynamicFieldTabSerializer
        if self.action == "bulk":
            return BulkUpdateDynamicFieldTabSerializer
        return DynamicFieldTabSerializer

    def get_queryset(self):
        if self.request.user.is_authenticated:
            queryset = DynamicFieldTab.objects.filter(
                company=self.request.user.membership.company,
            )
        elif self.request.query_params.get("key"):
            if not self.request.query_params.get("module"):
                return DynamicFieldTab.objects.none()

            key = self.request.query_params.get("key")
            queryset = DynamicFieldTab.objects.filter(
                Q(company__analysis__key=key) | Q(company__contracts__key=key),
            ).distinct()
        else:
            queryset = DynamicFieldTab.objects.none()
        return queryset.order_by("position")  # Order by position

    def perform_create(self, serializer):
        """
        Set creator to current user, handle position per module,
        and prevent duplicate entries.
        """
        validated_data = serializer.validated_data
        company = self.request.user.membership.company
        module = validated_data.get("module")
        name = validated_data.get("name")
        position = validated_data.get("position")

        # Set position if not provided
        if not position:
            max_position = (
                DynamicFieldTab.objects.filter(
                    company=company,
                    module=module,
                ).aggregate(Max("position"))["position__max"]
                or 0
            )
            position = max_position + 1

        # Check if a tab with the same company, name, and module already exists
        if DynamicFieldTab.objects.filter(
            company=company,
            name=name,
            module=module,
        ).exists():
            raise serializers.ValidationError(
                {
                    "name": _(
                        "A tab with this name already exists "
                        "for this company and module.",
                    ),
                },
            )

        # Proceed with saving the instance
        return serializer.save(
            creator=self.request.user,
            company=company,
            position=position,
        )

    def perform_update(self, serializer):
        """Handle position updates and reordering"""
        instance = self.get_object()
        new_name = serializer.validated_data.get("name", instance.name)
        if serializer.instance.is_mandatory and instance.name != new_name:
            raise serializers.ValidationError(
                {
                    "detail": "Cannot modify the name of a DynamicFieldTab "
                    "that is marked as mandatory.",
                },
            )
        old_position = instance.position
        instance = serializer.save()
        new_position = instance.position

        if old_position != new_position:
            self._reorder_positions(
                instance.company,
                instance,
                old_position,
                new_position,
            )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.is_mandatory:
            raise serializers.ValidationError(
                {
                    "detail": "Cannot delete a DynamicFieldTab "
                    "that is marked as mandatory.",
                },
            )
        try:
            position = instance.position
            company = instance.company
            self.perform_destroy(instance)
            self._reorder_after_delete(company, position)
            return Response(status=status.HTTP_204_NO_CONTENT)
        except ProtectedError as e:
            related_objects = e.args[1]
            error_message = {
                "detail": f"Cannot delete this DynamicFieldTab because it is "
                f"referenced by other objects. Protected references: "
                f"{', '.join(str(obj) for obj in related_objects)}",
            }
            return Response(error_message, status=status.HTTP_409_CONFLICT)

    def _reorder_positions(self, company, instance, old_position, new_position):
        """Helper method to reorder positions when updating"""
        queryset = DynamicFieldTab.objects.filter(
            company=company,
            module=instance.module,
        ).exclude(id=instance.id)
        if old_position < new_position:
            queryset.filter(
                position__gt=old_position,
                position__lte=new_position,
            ).update(position=F("position") - 1)
        elif old_position > new_position:
            queryset.filter(
                position__gte=new_position,
                position__lt=old_position,
            ).update(position=F("position") + 1)

    def _reorder_after_delete(self, company, deleted_position):
        """Helper method to reorder positions after deletion"""
        DynamicFieldTab.objects.filter(
            company=company,
            position__gt=deleted_position,
        ).update(position=F("position") - 1)

    @transaction.atomic
    @action(detail=False, methods=["put"], url_path="bulk")
    def bulk(self, request):
        """Bulk update multiple DynamicFieldTabs"""
        serializer = BulkUpdateDynamicFieldTabSerializer(
            data=request.data,
            many=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        # Get IDs from validated data
        instance_ids = [item["id"] for item in serializer.validated_data]
        # Fetch instances from the database
        instances = DynamicFieldTab.objects.filter(id__in=instance_ids)

        # Create a mapping of ID to instance for quick lookup
        instance_map = {instance.id: instance for instance in instances}

        # Check mandatory constraints
        for instance_id in instance_ids:
            instance = instance_map.get(instance_id)
            if not instance:
                raise serializers.ValidationError(
                    {"detail": f"DynamicFieldTab with ID {instance_id} not found."},
                )

        # Update all instances
        updated_instances = []
        for data in serializer.validated_data:
            instance_id = data["id"]
            instance = instance_map.get(instance_id)
            if not instance:
                raise serializers.ValidationError(
                    {"detail": f"DynamicFieldTab with ID {instance_id} not found."},
                )

            old_position = instance.position
            new_position = data.get("position", old_position)

            # Update instance fields
            for key, value in data.items():
                if key != "id":  # Skip the id field
                    setattr(instance, key, value)
            instance.save()
            updated_instances.append(instance)

            # Reorder positions if necessary
            if old_position != new_position:
                self._reorder_positions(
                    instance.company,
                    instance,
                    old_position,
                    new_position,
                )

        response_serializer = DynamicFieldTabSerializer(updated_instances, many=True)
        return Response(response_serializer.data, status=status.HTTP_200_OK)


class DynamicFieldGroupViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    """ViewSet for DynamicFieldGroup"""

    queryset = DynamicFieldGroup.objects.all()
    serializer_class = DynamicFieldGroupSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = DynamicFieldGroupFilter

    def get_serializer_class(self):
        if self.action == "create":
            return CreateDynamicFieldGroupSerializer
        if self.action in ["update", "partial_update"]:
            return UpdateDynamicFieldGroupSerializer
        if self.action == "bulk":
            return BulkUpdateDynamicFieldGroupSerializer
        return DynamicFieldGroupSerializer

    def get_queryset(self):
        if self.request.user.is_authenticated:
            queryset = DynamicFieldGroup.objects.filter(
                company=self.request.user.membership.company,
            )
        else:
            queryset = DynamicFieldGroup.objects.none()
        return queryset.order_by("position")  # Order by position

    def perform_create(self, serializer):
        """
        Set creator to current user, handle position,
        and prevent duplicate entries.
        """
        validated_data = serializer.validated_data
        company = self.request.user.membership.company
        name = validated_data.get("name")
        tab = validated_data.get("tab")
        position = validated_data.get("position")

        # Set position if not provided
        if not position:
            max_position = (
                DynamicFieldGroup.objects.filter(
                    company=company,
                    tab=tab,
                ).aggregate(Max("position"))["position__max"]
                or 0
            )
            position = max_position + 1

        # Check if a group with the same company and name already exists
        if DynamicFieldGroup.objects.filter(company=company, name=name).exists():
            raise serializers.ValidationError(
                {"name": _("A group with this name already exists for this company.")},
            )

        # Proceed with saving the instance
        return serializer.save(
            creator=self.request.user,
            company=company,
            position=position,
        )

    def perform_update(self, serializer):
        """Handle position updates and reordering"""
        instance = self.get_object()
        new_name = serializer.validated_data.get("name", instance.name)
        new_tab = serializer.validated_data.get("tab", instance.tab)
        if serializer.instance.is_mandatory and (
            instance.name != new_name or instance.tab != new_tab
        ):
            raise serializers.ValidationError(
                {
                    "detail": "Cannot modify the name or tab of a DynamicFieldGroup"
                    " that is marked as mandatory.",
                },
            )
        old_position = instance.position
        instance = serializer.save()
        new_position = instance.position

        if old_position != new_position:
            self._reorder_positions(
                instance.company,
                instance,
                old_position,
                new_position,
            )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.is_mandatory:
            raise serializers.ValidationError(
                {
                    "detail": "Cannot delete a DynamicFieldGroup "
                    "that is marked as mandatory.",
                },
            )
        try:
            position = instance.position
            company = instance.company
            self.perform_destroy(instance)
            self._reorder_after_delete(company, position)
            return Response(status=status.HTTP_204_NO_CONTENT)
        except ProtectedError as e:
            related_objects = e.args[1]
            error_message = {
                "detail": f"Cannot delete this DynamicFieldGroup because it is "
                f"referenced by other objects. Protected references: "
                f"{', '.join(str(obj) for obj in related_objects)}",
            }
            return Response(error_message, status=status.HTTP_409_CONFLICT)

    def _reorder_positions(self, company, instance, old_position, new_position):
        """Helper method to reorder positions when updating"""
        queryset = DynamicFieldGroup.objects.filter(company=company).exclude(
            id=instance.id,
        )
        if old_position < new_position:
            queryset.filter(
                position__gt=old_position,
                position__lte=new_position,
            ).update(position=F("position") - 1)
        elif old_position > new_position:
            queryset.filter(
                position__gte=new_position,
                position__lt=old_position,
            ).update(position=F("position") + 1)

    def _reorder_after_delete(self, company, deleted_position):
        """Helper method to reorder positions after deletion"""
        DynamicFieldGroup.objects.filter(
            company=company,
            position__gt=deleted_position,
        ).update(position=F("position") - 1)

    @transaction.atomic
    @action(detail=False, methods=["put"], url_path="bulk")
    def bulk(self, request):
        """Bulk update multiple DynamicFieldGroups"""
        serializer = BulkUpdateDynamicFieldGroupSerializer(
            data=request.data,
            many=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        # Get IDs from validated data
        instance_ids = [item["id"] for item in serializer.validated_data]
        # Fetch instances from the database
        instances = DynamicFieldGroup.objects.filter(id__in=instance_ids)

        # Create a mapping of ID to instance for quick lookup
        instance_map = {instance.id: instance for instance in instances}

        # Check if all requested IDs exist
        for instance_id in instance_ids:
            if instance_id not in instance_map:
                raise serializers.ValidationError(
                    {"detail": f"DynamicFieldGroup with ID {instance_id} not found."},
                )

        # Check mandatory constraints
        for data in serializer.validated_data:
            instance = instance_map[data["id"]]
            if instance.is_mandatory:
                new_tab = data.get("tab", instance.tab)
                if new_tab != instance.tab:
                    raise serializers.ValidationError(
                        {
                            "detail": f"Cannot modify the tab of DynamicFieldGroup "
                            f"{instance.id} as it is marked as mandatory.",
                        },
                    )

        # Update all instances
        updated_instances = []
        for data in serializer.validated_data:
            instance = instance_map[data["id"]]
            old_position = instance.position
            new_position = data.get("position", old_position)

            # Update instance fields
            for key, value in data.items():
                if key != "id":  # Skip the id field
                    setattr(instance, key, value)
            instance.save()
            updated_instances.append(instance)

            # Reorder positions if necessary
            if old_position != new_position:
                self._reorder_positions(
                    instance.company,
                    instance,
                    old_position,
                    new_position,
                )

        response_serializer = DynamicFieldGroupSerializer(updated_instances, many=True)
        return Response(response_serializer.data, status=status.HTTP_200_OK)


class DynamicFieldViewSet(
    CreateModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
    ListModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    """ViewSet for DynamicField"""

    queryset = DynamicField.objects.all()
    serializer_class = DynamicFieldSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = DynamicFieldFilter

    def get_queryset(self):
        if self.request.user.is_authenticated:
            queryset = DynamicField.objects.filter(
                company=self.request.user.membership.company,
            )
        else:
            queryset = DynamicField.objects.none()
        return queryset.order_by("position")  # Ensure consistent ordering by position

    def get_serializer_class(self):
        if self.action == "create":
            return CreateDynamicFieldSerializer
        if self.action in ["update", "partial_update"]:
            return UpdateDynamicFieldSerializer
        if self.action == "bulk":
            return BulkUpdateDynamicFieldSerializer
        return DynamicFieldSerializer

    def perform_create(self, serializer):
        """
        Set creator to current user, handle position,
        and prevent duplicate entries.
        """
        validated_data = serializer.validated_data
        company = self.request.user.membership.company
        name = validated_data.get("name")
        tab = validated_data.get("tab")
        group = validated_data.get("group")
        position = validated_data.get("position")

        # Set position if not provided
        if not position:
            max_position = (
                DynamicField.objects.filter(
                    company=company,
                    tab=tab,
                    group=group,
                ).aggregate(Max("position"))["position__max"]
                or 0
            )
            position = max_position + 1

        # Check if a field with the same company, module, and name already exists
        if DynamicField.objects.filter(
            company=company,
            module=tab.module,
            name=name,
        ).exists():
            raise serializers.ValidationError(
                {
                    "name": _(
                        "A field with this name already exists "
                        "for this company and module.",
                    ),
                },
            )

        # Proceed with saving the instance
        return serializer.save(
            creator=self.request.user,
            company=company,
            position=position,
        )

    def perform_update(self, serializer):
        """Handle position updates and reordering"""
        instance = self.get_object()

        # Check editable constraints
        if not instance.editable:
            new_name = serializer.validated_data.get("name", instance.name)
            new_max_length = serializer.validated_data.get(
                "max_length",
                instance.max_length,
            )
            new_is_required = serializer.validated_data.get(
                "is_required",
                instance.is_required,
            )
            new_is_list_display = serializer.validated_data.get(
                "is_list_display",
                instance.is_list_display,
            )
            new_default_value = serializer.validated_data.get(
                "default_value",
                instance.default_value,
            )
            new_columns_count = serializer.validated_data.get(
                "columns_count",
                instance.columns_count,
            )
            new_tab = serializer.validated_data.get("tab", instance.tab)
            new_group = serializer.validated_data.get("group", instance.group)
            new_is_active = serializer.validated_data.get(
                "is_active",
                instance.is_active,
            )
            new_dependencies = serializer.validated_data.get(
                "dependencies",
                instance.dependencies,
            )

            if (
                new_name != instance.name
                or new_max_length != instance.max_length
                or new_is_required != instance.is_required
                or new_is_list_display != instance.is_list_display
                or new_default_value != instance.default_value
                or new_columns_count != instance.columns_count
                or new_tab != instance.tab
                or new_group != instance.group
                or new_is_active != instance.is_active
                or new_dependencies != instance.dependencies
            ):
                raise serializers.ValidationError(
                    {
                        "detail": "Cannot modify a DynamicField that "
                        "is marked as non-editable.",
                    },
                )

        # Save the instance
        old_position = instance.position
        instance = serializer.save()
        new_position = instance.position

        # Reorder if position changed
        if old_position != new_position:
            self._reorder_positions(
                instance.company,
                instance,
                old_position,
                new_position,
            )

    def destroy(self, request, *args, **kwargs):
        """Handle deletion and reorder positions"""
        instance = self.get_object()
        if not instance.editable:
            raise serializers.ValidationError(
                {
                    "detail": "Cannot delete a DynamicField "
                    "that is marked as non-editable.",
                },
            )
        try:
            instance.customer_values.all().delete()
            instance.analysis_values.all().delete()
            instance.contract_values.all().delete()
            instance.documents.all().delete()

            position = instance.position
            company = instance.company
            tab = instance.tab
            group = instance.group
            self.perform_destroy(instance)
            self._reorder_after_delete(company, tab, group, position)
            return Response(status=status.HTTP_204_NO_CONTENT)
        except ProtectedError as e:
            related_objects = e.args[1]
            error_message = {
                "detail": f"Cannot delete this DynamicField because it is referenced "
                f"by other objects. Protected references: "
                f"{', '.join(str(obj) for obj in related_objects)}",
            }
            return Response(error_message, status=status.HTTP_409_CONFLICT)

    def _reorder_positions(self, company, instance, old_position, new_position):
        """Helper method to reorder positions when updating"""
        queryset = DynamicField.objects.filter(
            company=company,
            tab=instance.tab,
            group=instance.group,
        ).exclude(id=instance.id)
        if old_position < new_position:
            # Moving down: decrease positions of items between old and new position
            queryset.filter(
                position__gt=old_position,
                position__lte=new_position,
            ).update(position=F("position") - 1)
        elif old_position > new_position:
            # Moving up: increase positions of items between new and old position
            queryset.filter(
                position__gte=new_position,
                position__lt=old_position,
            ).update(position=F("position") + 1)

    def _reorder_after_delete(self, company, tab, group, deleted_position):
        """Helper method to reorder positions after deletion"""
        DynamicField.objects.filter(
            company=company,
            tab=tab,
            group=group,
            position__gt=deleted_position,
        ).update(position=F("position") - 1)

    @transaction.atomic
    @action(detail=False, methods=["put"], url_path="bulk")
    def bulk(self, request):
        """Bulk update multiple DynamicFields"""
        serializer = BulkUpdateDynamicFieldSerializer(
            data=request.data,
            many=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        # Get IDs from validated data
        instance_ids = [item["id"] for item in serializer.validated_data]
        # Fetch instances from the database
        instances = DynamicField.objects.filter(
            id__in=instance_ids,
            company=self.request.user.membership.company,
        )

        # Create a mapping of ID to instance for quick lookup
        instance_map = {instance.id: instance for instance in instances}

        # Check if all requested IDs exist
        for instance_id in instance_ids:
            if instance_id not in instance_map:
                raise serializers.ValidationError(
                    {"detail": f"DynamicField with ID {instance_id} not found."},
                )

        # Check non-editable constraints
        for data in serializer.validated_data:
            instance = instance_map[data["id"]]
            if not instance.editable:
                new_tab = data.get("tab", instance.tab)
                new_group = data.get("group", instance.group)
                new_is_active = data.get("is_active", instance.is_active)
                if (
                    new_tab != instance.tab
                    or new_group != instance.group
                    or new_is_active != instance.is_active
                ):
                    raise serializers.ValidationError(
                        {
                            "detail": f"Cannot modify DynamicField {instance.id}"
                            f" as it is marked as non-editable.",
                        },
                    )

        # Validate unique positions within each company, tab, group
        position_checks = {}
        for data in serializer.validated_data:
            instance = instance_map[data["id"]]
            tab = data.get("tab", instance.tab)
            group = data.get("group", instance.group)
            new_position = data.get("position", instance.position)
            key = (
                instance.company_id,
                tab.id if tab else None,
                group.id if group else None,
            )
            if key not in position_checks:
                position_checks[key] = set()
            if new_position in position_checks[key]:
                raise serializers.ValidationError(
                    {
                        "detail": f"Duplicate position {new_position} "
                        f"for company {instance.company_id}, tab {tab.id}, "
                        f"group {group.id}.",
                    },
                )
            position_checks[key].add(new_position)

        # Update instances
        updated_instances = []
        for data in serializer.validated_data:
            instance = instance_map[data["id"]]
            old_position = instance.position
            new_position = data.get(
                "position",
                old_position,
            )  # Use provided position or keep existing

            # Update instance fields (excluding position and read-only fields)
            for key, value in data.items():
                if key not in ("id", "position", "created_at", "updated_at", "creator"):
                    setattr(instance, key, value)
            instance.position = new_position
            instance.save()
            updated_instances.append(instance)

            # Reorder positions if necessary
            if old_position != new_position:
                self._reorder_positions(
                    instance.company,
                    instance,
                    old_position,
                    new_position,
                )

        response_serializer = DynamicFieldSerializer(updated_instances, many=True)
        return Response(response_serializer.data, status=status.HTTP_200_OK)
