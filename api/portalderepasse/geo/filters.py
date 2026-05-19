import operator
from functools import reduce

from django.db.models import Q
from django_filters import rest_framework as filters

from portalderepasse.geo.models import City
from portalderepasse.geo.models import State


class CityFilter(filters.FilterSet):
    name = filters.CharFilter(field_name="name", lookup_expr="icontains")

    class Meta:
        model = City
        fields = ["name", "state__id"]


class StateFilter(filters.FilterSet):
    name = filters.CharFilter(field_name="name", lookup_expr="icontains")

    class Meta:
        model = State
        fields = ["name"]


class LocationFilter(filters.FilterSet):
    type_choices = (
        ("country", "country"),
        ("region", "region"),
        ("state", "state"),
        ("city", "city"),
    )

    type = filters.ChoiceFilter(
        choices=type_choices,
        method="single_type_filter_adapter",
    )
    types = filters.MultipleChoiceFilter(choices=type_choices, method="filter_types")

    def filter_types(self, queryset, name, value):
        type_filters = {
            "country": Q(
                country__isnull=False,
                region__isnull=True,
                state__isnull=True,
                city__isnull=True,
            ),
            "region": Q(
                country__isnull=False,
                region__isnull=False,
                state__isnull=True,
                city__isnull=True,
            ),
            "state": Q(
                country__isnull=False,
                region__isnull=False,
                state__isnull=False,
                city__isnull=True,
            ),
            "city": Q(
                country__isnull=False,
                region__isnull=False,
                state__isnull=False,
                city__isnull=False,
            ),
        }

        conditions = [
            type_filters[condition] for condition in value if condition in type_filters
        ]
        if conditions:
            return queryset.filter(reduce(operator.or_, conditions))
        return queryset

    def single_type_filter_adapter(self, queryset, name, value):
        return self.filter_types(queryset, name, [value])
