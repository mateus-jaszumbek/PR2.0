from datetime import datetime

from django.db.models import OuterRef
from django.db.models import Q
from django.db.models import Subquery
from django_filters import rest_framework as filters
from rest_framework.exceptions import ValidationError

from portalderepasse.contracts.models import Contract
from portalderepasse.contracts.models import ContractLog
from portalderepasse.dynamic_fields.formatters import remove_punctuation
from portalderepasse.utils.filters import NumberCSVFilter


class ContractFilter(filters.FilterSet):
    number = filters.NumberFilter(field_name="number", lookup_expr="exact")

    responsible_user = filters.NumberFilter(field_name="responsible_users__id")
    responsible_user__name = filters.CharFilter(
        field_name="responsible_users__name",
        lookup_expr="icontains",
    )

    company_partner = filters.NumberFilter(
        field_name="partnerships__company_partner__id",
    )
    company_partner__contact = filters.NumberFilter(
        field_name="partnerships__responsible_contacts__id",
    )
    company_partner__name = filters.CharFilter(
        field_name="partnerships__company_partner__name",
        lookup_expr="icontains",
    )

    customer = filters.NumberFilter(field_name="customers__id")
    customer__name = filters.CharFilter(method="filter_customer__name")
    customer__cpf = filters.CharFilter(method="filter_customer__cpf")

    current_stage = NumberCSVFilter(method="filter_current_stage")

    latest_evolution__to_stage = filters.NumberFilter(
        method="filter_latest_evolution__to_stage",
    )
    latest_evolution__from_stage = filters.NumberFilter(
        method="filter_latest_evolution__from_stage",
    )
    latest_evolution__created_at__gte = filters.CharFilter(
        method="filter_latest_evolution__created_at__gte",
    )
    latest_evolution__created_at__lte = filters.CharFilter(
        method="filter_latest_evolution__created_at__lte",
    )

    created_at = filters.CharFilter(method="filter_created_at_exact")
    created_at__gte = filters.CharFilter(method="filter_created_at_gte")
    created_at__lte = filters.CharFilter(method="filter_created_at_lte")

    search = filters.CharFilter(method="filter_search")

    latest_evolution_log_qs = ContractLog.objects.filter(
        contract=OuterRef("pk"),
        type="evolution",
    ).order_by("-created_at")

    @staticmethod
    def filter_customer__name(queryset, name, value):
        return queryset.filter(
            customers__dynamic_values__field__name="Nome completo",
            customers__dynamic_values__value__icontains=value,
        ).distinct()

    @staticmethod
    def filter_customer__cpf(queryset, name, value):
        if cpf := remove_punctuation(value):
            return queryset.filter(
                customers__dynamic_values__field__name="CPF",
                customers__dynamic_values__value__icontains=cpf,
            ).distinct()
        return queryset

    def filter_current_stage(self, queryset, name, value):
        queryset = queryset.annotate(
            current_stage_id=Subquery(
                self.latest_evolution_log_qs.values("to_stage__id")[:1],
            ),
        )
        return queryset.filter(current_stage_id__in=value).distinct()

    def filter_latest_evolution__to_stage(self, queryset, name, value):
        queryset = queryset.annotate(
            to_stage_id=Subquery(
                self.latest_evolution_log_qs.values("to_stage__id")[:1],
            ),
        )
        return queryset.filter(to_stage_id=value).distinct()

    def filter_latest_evolution__from_stage(self, queryset, name, value):
        queryset = queryset.annotate(
            from_stage_id=Subquery(
                self.latest_evolution_log_qs.values("from_stage__id")[:1],
            ),
        )
        return queryset.filter(from_stage_id=value).distinct()

    def filter_latest_evolution__created_at__gte(self, queryset, name, value):
        try:
            start_date = datetime.strptime(value, "%Y-%m-%d").date()
            queryset = queryset.annotate(
                latest_log_created_at=Subquery(
                    self.latest_evolution_log_qs.values("created_at")[:1],
                ),
            )
            return queryset.filter(latest_log_created_at__date__gte=start_date)
        except ValueError:
            raise ValidationError(
                "Invalid date format for latest_evolution__created_at__gte. "
                "Use YYYY-MM-DD.",
            )

    def filter_latest_evolution__created_at__lte(self, queryset, name, value):
        try:
            end_date = datetime.strptime(value, "%Y-%m-%d").date()
            queryset = queryset.annotate(
                latest_log_created_at=Subquery(
                    self.latest_evolution_log_qs.values("created_at")[:1],
                ),
            )
            return queryset.filter(latest_log_created_at__date__lte=end_date)
        except ValueError:
            raise ValidationError(
                "Invalid date format for latest_evolution__created_at__lte. "
                "Use YYYY-MM-DD.",
            )

    @staticmethod
    def filter_created_at_exact(queryset, name, value):
        try:
            date = datetime.strptime(value, "%Y-%m-%d").date()
            return queryset.filter(created_at__date=date)
        except ValueError:
            raise ValidationError("Invalid date format for created_at. Use YYYY-MM-DD.")

    @staticmethod
    def filter_created_at_gte(queryset, name, value):
        try:
            start_date = datetime.strptime(value, "%Y-%m-%d").date()
            return queryset.filter(created_at__date__gte=start_date)
        except ValueError:
            raise ValidationError(
                "Invalid date format for created_at__gte. Use YYYY-MM-DD.",
            )

    @staticmethod
    def filter_created_at_lte(queryset, name, value):
        try:
            end_date = datetime.strptime(value, "%Y-%m-%d").date()
            return queryset.filter(created_at__date__lte=end_date)
        except ValueError:
            raise ValidationError(
                "Invalid date format for created_at__lte. Use YYYY-MM-DD.",
            )

    def filter_search(self, queryset, name, value):
        term = value.strip()
        if not term:
            return queryset

        queryset = queryset.annotate(
            current_stage_name=Subquery(
                self.latest_evolution_log_qs.values("to_stage__name")[:1],
            ),
            current_stage_group_name=Subquery(
                self.latest_evolution_log_qs.values("to_stage__group__name")[:1],
            ),
        )

        search_query = (
            Q(number__icontains=term)
            | Q(
                customers__dynamic_values__field__name="Nome completo",
                customers__dynamic_values__value__icontains=term,
            )
            | Q(responsible_users__name__icontains=term)
            | Q(partnerships__company_partner__name__icontains=term)
            | Q(partnerships__responsible_contacts__name__icontains=term)
            | Q(current_stage_name__icontains=term)
            | Q(current_stage_group_name__icontains=term)
            | Q(
                dynamic_values__field__name="UF do imóvel",
                dynamic_values__value__icontains=term,
            )
            | Q(
                dynamic_values__field__name="Cidade do imóvel",
                dynamic_values__value__icontains=term,
            )
        )

        normalized_term = remove_punctuation(term)
        if normalized_term:
            search_query |= Q(
                customers__dynamic_values__field__name="CPF",
                customers__dynamic_values__value__icontains=normalized_term,
            )

        # Search by company dynamic fields
        company = self.request.user.membership.company
        fields = company.dynamic_fields.filter(module="contracts", is_list_display=True)

        for field in fields:
            if field.type in ("cpf", "cnpj", "phone"):
                if normalized_term:
                    search_query |= Q(
                        dynamic_values__field__id=field.id,
                        dynamic_values__value__icontains=normalized_term,
                    )
            else:
                search_query |= Q(
                    dynamic_values__field__id=field.id,
                    dynamic_values__value__icontains=term,
                )

        return queryset.filter(search_query).distinct()

    def filter_queryset(self, queryset):
        queryset = super().filter_queryset(queryset)

        if self.request.user.is_authenticated:
            queryset = queryset.filter(company=self.request.user.membership.company)

        for key, value in self.request.query_params.items():
            if isinstance(key, int):
                queryset = queryset.filter(
                    Q(dynamic_values__field=key)
                    & Q(
                        Q(dynamic_values__value__icontains=value)
                        | Q(dynamic_values__value__icontains=remove_punctuation(value)),
                    ),
                )

        return queryset.distinct()

    class Meta:
        model = Contract
        fields = [
            "analysis__number",
        ]
