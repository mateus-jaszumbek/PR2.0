from django_filters import rest_framework as filters

from portalderepasse.workflow.models import WorkflowGroup
from portalderepasse.workflow.models import WorkflowStage


class WorkflowGroupFilter(filters.FilterSet):
    module = filters.CharFilter(method="filter_module")
    created_at__gte = filters.DateTimeFilter(field_name="created_at", lookup_expr="gte")
    created_at__lt = filters.DateTimeFilter(field_name="created_at", lookup_expr="lt")

    responsible_user = filters.NumberFilter(field_name="responsible_users__id")

    company_partner = filters.NumberFilter(
        field_name="partnerships__company_partner__id",
    )
    company_partner__contact = filters.NumberFilter(
        field_name="partnerships__responsible_contacts__id",
    )

    class Meta:
        model = WorkflowGroup
        fields = ["module"]

    def filter_module(self, queryset, name, value):
        if value in dict(WorkflowGroup.MODULES):
            return queryset.filter(module=value)
        return queryset.none()


class WorkflowStageFilter(filters.FilterSet):
    module = filters.CharFilter(method="filter_module")

    class Meta:
        model = WorkflowStage
        fields = ["module"]

    def filter_module(self, queryset, name, value):
        if value in dict(WorkflowStage.MODULES):
            return queryset.filter(module=value)
        return queryset.none()
