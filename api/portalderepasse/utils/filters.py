from django_filters.rest_framework import BaseCSVFilter
from django_filters.rest_framework import NumberFilter


class NumberCSVFilter(BaseCSVFilter, NumberFilter):
    pass
