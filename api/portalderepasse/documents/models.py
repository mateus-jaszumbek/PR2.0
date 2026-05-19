import pghistory
from django.contrib.auth import get_user_model
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.db import models
from django.utils.translation import gettext_lazy as _
from simple_history.models import HistoricalRecords

from portalderepasse.companies.models import Company
from portalderepasse.dynamic_fields.models import DynamicField

User = get_user_model()


@pghistory.track()
class Document(models.Model):
    file = models.FileField(upload_to="documents/")
    company = models.ForeignKey(
        Company,
        on_delete=models.PROTECT,
        related_name="documents",
    )
    content_type = models.ForeignKey(ContentType, on_delete=models.PROTECT)
    object_id = models.PositiveIntegerField()
    content_object = GenericForeignKey()
    dynamic_field = models.ForeignKey(
        DynamicField,
        related_name="documents",
        on_delete=models.PROTECT,
    )
    issued_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    creator = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="created_documents",
    )
    previous_document = models.ForeignKey(
        "self",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        unique=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("document")
        verbose_name_plural = _("document")

    def __str__(self):
        return f"document {self.id}"
