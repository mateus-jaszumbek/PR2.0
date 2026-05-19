from django.db import models
from django.utils.translation import gettext_lazy as _

CONTINENT_CHOICES = (
    ("OC", "Oceania"),
    ("EU", "Europa"),
    ("AF", "Africa"),
    ("NA", "América do Norte"),
    ("AN", "Antarctica"),
    ("SA", "América do Sul"),
    ("AS", "Asia"),
)


class Country(models.Model):
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=3, unique=True)
    continent = models.CharField(max_length=2, db_index=True, choices=CONTINENT_CHOICES)
    phone = models.CharField(max_length=20, null=True, blank=True)

    class Meta:
        verbose_name = _("country")
        verbose_name_plural = _("countries")
        ordering = ["name"]

    def __str__(self):
        return self.name


class Region(models.Model):
    name = models.CharField(max_length=255)
    code = models.CharField(max_length=10, unique=True)
    country = models.ForeignKey(
        Country,
        on_delete=models.PROTECT,
        related_name="regions",
    )

    class Meta:
        verbose_name = _("region")
        verbose_name_plural = _("regions")
        ordering = ["name"]

    def __str__(self):
        return self.name


class State(models.Model):
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=200, unique=True)
    region = models.ForeignKey(Region, on_delete=models.CASCADE, related_name="states")

    class Meta:
        verbose_name = _("state")
        verbose_name_plural = _("states")
        ordering = ["name"]

    def __str__(self):
        return self.name


class City(models.Model):
    name = models.CharField(max_length=200)
    state = models.ForeignKey(State, on_delete=models.CASCADE, related_name="cities")

    class Meta:
        verbose_name = _("city")
        verbose_name_plural = _("cities")
        ordering = ["name"]

    def __str__(self):
        return self.name


class Location(models.Model):
    country = models.ForeignKey(
        Country,
        on_delete=models.CASCADE,
        related_name="locations",
    )
    region = models.ForeignKey(
        Region,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="locations",
    )
    state = models.ForeignKey(
        State,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="locations",
    )
    city = models.ForeignKey(
        City,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="locations",
    )
    order = models.PositiveIntegerField(default=1)

    class Meta:
        verbose_name = _("location")
        verbose_name_plural = _("locations")
        constraints = [
            models.UniqueConstraint(
                fields=["country", "region", "state", "city"],
                name="unique_location",
            ),
        ]
        ordering = ["-order"]

    def __str__(self):
        if self.city:
            return f"CIDADE: {self.city.name}"
        if not self.city and self.state:
            return f"ESTADO: {self.state.name}"
        if not self.city and not self.state and self.region:
            return f"REGIÃO: {self.region.name}"
        if not self.city and not self.state and not self.region and self.country:
            return f"PAÍS: {self.country.name}"
        return ""

    @property
    def type(self):
        if self.city:
            return "city"
        if not self.city and self.state:
            return "state"
        if not self.city and not self.state and self.region:
            return "region"
        if not self.city and not self.state and not self.region and self.country:
            return "country"
        return ""
