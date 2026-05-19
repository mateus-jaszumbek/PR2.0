from django.contrib import admin

from portalderepasse.geo.models import City
from portalderepasse.geo.models import Country
from portalderepasse.geo.models import Location
from portalderepasse.geo.models import Region
from portalderepasse.geo.models import State


@admin.register(Country)
class CountryAdmin(admin.ModelAdmin):
    """
    ModelAdmin for Country.
    """

    list_display = (
        "name",
        "continent",
    )
    search_fields = ("name",)
    list_filter = ("continent",)


@admin.register(Region)
class RegionAdmin(admin.ModelAdmin):
    """
    ModelAdmin for Region.
    """


@admin.register(State)
class StateAdmin(admin.ModelAdmin):
    """
    ModelAdmin for State.
    """


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    """
    ModelAdmin for City.
    """

    list_display = (
        "name",
        "state",
    )
    search_fields = (
        "search_names",
        "geoname_id",
    )
    list_filter = ("state",)


@admin.register(Location)
class LocationAdmin(admin.ModelAdmin):
    """
    ModelAdmin for Region.
    """
