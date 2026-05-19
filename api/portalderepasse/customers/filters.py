from django.db.models import Q
from django_filters import rest_framework as filters

from portalderepasse.customers.models import Customer
from portalderepasse.dynamic_fields.formatters import remove_punctuation


class CustomerFilter(filters.FilterSet):
    search = filters.CharFilter(method="filter_search")

    def filter_search(self, queryset, name, value):
        term = value.strip()

        if not term:
            return queryset

        search_query = (
            Q(
                dynamic_values__field__name="Nome completo",
                dynamic_values__value__icontains=term,
            )
            | Q(
                dynamic_values__field__name="E-mail",
                dynamic_values__value__icontains=term,
            )
            | Q(
                dynamic_values__field__name="Bairro",
                dynamic_values__value__icontains=term,
            )
            | Q(
                dynamic_values__field__name="Cidade",
                dynamic_values__value__icontains=term,
            )
        )

        normalized_term = remove_punctuation(term)
        if normalized_term:
            search_query |= Q(
                dynamic_values__field__name="CPF",
                dynamic_values__value__contains=normalized_term,
            )

        fields = self.request.user.membership.company.dynamic_fields.filter(
            module="customers",
            is_list_display=True,
        )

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

        # Use distinct to avoid duplicate results from ManyToMany relationships
        return queryset.filter(search_query).distinct()

    def filter_queryset(self, queryset):
        queryset = super().filter_queryset(queryset)

        # Dynamic field filters for Customers
        valid_fields = {
            str(field.id): field
            for field in self.request.user.membership.company.dynamic_fields.filter(
                module="customers",
            )
        }

        for key, value in self.request.query_params.items():
            field = valid_fields.get(key)
            if field and value:
                search_value = (
                    remove_punctuation(value)
                    if field.type in ("cpf", "cnpj", "phone")
                    else value
                )
                if search_value:
                    queryset = queryset.filter(
                        Q(
                            dynamic_values__field=field.id,
                            dynamic_values__value__icontains=search_value,
                        ),
                    )

        return queryset.distinct()

    class Meta:
        model = Customer
        fields = []
