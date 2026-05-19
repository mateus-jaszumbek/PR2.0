from rest_framework import serializers

from portalderepasse.geo.models import City
from portalderepasse.geo.models import Country
from portalderepasse.geo.models import Location
from portalderepasse.geo.models import Region
from portalderepasse.geo.models import State


class StateSerializer(serializers.ModelSerializer):
    class Meta:
        model = State
        fields = [
            "id",
            "code",
            "name",
            "region",
        ]

        depth = 1


class StateRetrieveSerializer(serializers.ModelSerializer):
    class Meta:
        model = State
        fields = [
            "id",
            "code",
            "name",
            "region",
        ]


class CitySerializer(serializers.ModelSerializer):
    state = serializers.PrimaryKeyRelatedField(many=False, queryset=State.objects.all())

    class Meta:
        model = City
        fields = [
            "id",
            "name",
            "state",
        ]
        depth = 1


class CityRetrieveSerializer(serializers.ModelSerializer):
    class Meta:
        model = City
        fields = [
            "id",
            "name",
            "state",
        ]


class RegionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Region
        fields = [
            "id",
            "code",
            "name",
            "country",
        ]


class CountrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Country
        fields = [
            "id",
            "code",
            "name",
            "continent",
        ]


class LocationSerializer(serializers.ModelSerializer):
    state = StateRetrieveSerializer(many=False)
    city = CityRetrieveSerializer(many=False)
    region = RegionSerializer(many=False)
    country = CountrySerializer(many=False)

    class Meta:
        model = Location
        fields = [
            "id",
            "type",
            "city",
            "state",
            "region",
            "country",
        ]
