import django_filters
from django.db.models import Q
from django.utils import timezone
from django_filters import filters

from portalderepasse.plans.models import Subscription


class SubscriptionFilter(django_filters.FilterSet):
    is_active = filters.BooleanFilter(method="filter_active")

    def filter_active(self, queryset, name, value):
        condition = Q(
            Q(suspension_applied_at=None)
            & Q(Q(valid_until=None) | Q(valid_until__gt=timezone.now())),
        )

        if not value:
            condition.negate()

        return queryset.filter(condition)

    class Meta:
        model = Subscription
        fields = [
            "is_active",
            "company",
        ]
