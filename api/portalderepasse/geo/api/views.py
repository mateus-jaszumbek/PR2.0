from rest_framework.mixins import ListModelMixin
from rest_framework.mixins import RetrieveModelMixin
from rest_framework.permissions import AllowAny
from rest_framework.viewsets import GenericViewSet

from portalderepasse.geo.api.serializers import CitySerializer
from portalderepasse.geo.api.serializers import LocationSerializer
from portalderepasse.geo.api.serializers import StateSerializer
from portalderepasse.geo.filters import CityFilter
from portalderepasse.geo.filters import LocationFilter
from portalderepasse.geo.filters import StateFilter
from portalderepasse.geo.models import City
from portalderepasse.geo.models import Location
from portalderepasse.geo.models import State
from portalderepasse.utils.pagination import GeoResultsSetPagination


class StateViewSet(
    RetrieveModelMixin,
    ListModelMixin,
    GenericViewSet,
):
    serializer_class = StateSerializer
    permission_classes = [
        AllowAny,
    ]
    pagination_class = GeoResultsSetPagination
    queryset = State.objects.all()
    filterset_class = StateFilter
    lookup_field = "id"


class CityViewSet(
    RetrieveModelMixin,
    ListModelMixin,
    GenericViewSet,
):
    serializer_class = CitySerializer
    permission_classes = [
        AllowAny,
    ]
    pagination_class = GeoResultsSetPagination
    queryset = City.objects.all()
    filterset_class = CityFilter
    lookup_field = "id"


class LocationViewSet(
    RetrieveModelMixin,
    ListModelMixin,
    GenericViewSet,
):
    serializer_class = LocationSerializer
    permission_classes = [
        AllowAny,
    ]
    pagination_class = GeoResultsSetPagination
    queryset = Location.objects.all()
    lookup_field = "id"
    filterset_class = LocationFilter
    search_fields = ["country__name", "region__name", "state__name", "city__name"]
