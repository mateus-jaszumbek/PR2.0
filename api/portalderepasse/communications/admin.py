from django.contrib import admin
from django.utils.translation import gettext_lazy as _

from .models import Communication


@admin.register(Communication)
class CommunicationAdmin(admin.ModelAdmin):
    list_display = (
        "code",
        "name",
        "company",
        "module",
        "is_active",
        "is_mandatory",
        "creator",
        "created_at",
    )
    list_filter = (
        "module",
        "is_active",
        "is_mandatory",
        "is_staff_communication",
    )
    search_fields = (
        "code",
        "name",
        "description",
    )
    readonly_fields = (
        "created_at",
        "updated_at",
    )
    filter_horizontal = ("staff_allowlist",)
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "code",
                    "name",
                    "description",
                    "position",
                    "module",
                    "has_complete_implementation",
                    "is_active",
                    "is_mandatory",
                    "is_staff_communication",
                    "staff_allowlist",
                    "send_to_client",
                    "send_to_partner",
                    "send_to_responsible",
                ),
            },
        ),
        (
            _("Channels"),
            {
                "fields": (
                    "is_whatsapp_supported",
                    "is_email_supported",
                    "is_notification_supported",
                    "is_whatsapp_active",
                    "is_email_active",
                    "is_notification_active",
                ),
            },
        ),
        (
            _("Templates"),
            {
                "fields": (
                    "email_subject",
                    "email_body",
                    "whatsapp_body",
                    "notification_body",
                ),
            },
        ),
        (
            _("Metadata"),
            {
                "fields": (
                    "company",
                    "creator",
                    "created_at",
                    "updated_at",
                ),
            },
        ),
    )
