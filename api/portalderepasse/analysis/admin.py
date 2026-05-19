from django.contrib import admin
from django.utils.translation import gettext_lazy as _

from portalderepasse.analysis.models import Analysis
from portalderepasse.analysis.models import AnalysisApplication
from portalderepasse.analysis.models import AnalysisAttachment
from portalderepasse.analysis.models import AnalysisDynamicField
from portalderepasse.analysis.models import AnalysisDynamicFieldValue
from portalderepasse.analysis.models import AnalysisLog
from portalderepasse.analysis.models import AnalysisPartnership
from portalderepasse.analysis.models import AnalysisResponsibility
from portalderepasse.dynamic_fields.models import DynamicField


class AnalysisApplicationInline(admin.TabularInline):
    model = AnalysisApplication
    extra = 0
    raw_id_fields = ["customer"]
    autocomplete_fields = ["customer", "creator"]


class AnalysisResponsibilityInline(admin.TabularInline):
    model = AnalysisResponsibility
    extra = 0
    autocomplete_fields = ["user", "creator"]


class AnalysisPartnershipInline(admin.TabularInline):
    model = AnalysisPartnership
    extra = 0
    autocomplete_fields = ["company_partner", "creator"]
    filter_horizontal = ["responsible_contacts"]


class AnalysisLogInline(admin.TabularInline):
    model = AnalysisLog
    extra = 0
    fields = [
        "type",
        "from_stage",
        "to_stage",
        "reason",
        "note",
        "creator",
        "created_at",
    ]
    readonly_fields = ["creator", "created_at"]
    ordering = ["-created_at"]
    can_delete = False  # Optional: prevent deletion from inline if desired

    def has_add_permission(self, request, obj=None):
        # Optional: prevent adding new logs from inline
        # if you want to use the separate admin
        return False

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("from_stage", "to_stage", "creator")
        )


@admin.register(Analysis)
class AnalysisAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "number",
        "company",
        "creator",
        "created_at",
        "updated_at",
    ]
    list_filter = [
        "company",
        "creator",
        "created_at",
        "required_dynamic_fields",
        "unrequired_dynamic_fields",
    ]
    search_fields = [
        "id",
        "number",
        "company__name",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "number",
                    "company",
                    "creator",
                    "required_dynamic_fields",
                    "unrrequired_dynamic_fields",
                ),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": ("created_at", "updated_at"),
            },
        ),
    )
    inlines = [
        AnalysisApplicationInline,
        AnalysisResponsibilityInline,
        AnalysisPartnershipInline,
        AnalysisLogInline,
    ]
    autocomplete_fields = [
        "company",
        "creator",
    ]
    filter_horizontal = ["required_dynamic_fields", "unrequired_dynamic_fields"]

    def formfield_for_manytomany(self, db_field, request, **kwargs):
        if db_field.name in ("required_dynamic_fields", "unrequired_dynamic_fields"):
            # Filter DynamicField by company, module="customers", and is_required
            if (
                request.user.is_authenticated
                and hasattr(request.user, "membership")
                and request.user.membership.company
            ):
                kwargs["queryset"] = DynamicField.objects.filter(
                    company=request.user.membership.company,
                    module__in=["customers", "analysis"],
                    is_required=db_field.name != "required_dynamic_fields",
                )
            else:
                kwargs["queryset"] = DynamicField.objects.none()
        return super().formfield_for_manytomany(db_field, request, **kwargs)

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("company", "creator")
            .prefetch_related(
                "documents",
                "required_dynamic_fields",
                "unrequired_dynamic_fields",
            )
        )


@admin.register(AnalysisLog)
class AnalysisLogAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "analysis",
        "type",
        "from_stage",
        "to_stage",
        "creator",
        "created_at",
    ]
    list_filter = [
        "type",
        "creator",
        "created_at",
    ]
    search_fields = [
        "analysis__id",
        "analysis__number",
        "reason",
        "note",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "analysis",
                    "type",
                    "from_stage",
                    "to_stage",
                    "reason",
                    "note",
                    "creator",
                ),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": ("created_at", "updated_at"),
            },
        ),
    )
    autocomplete_fields = [
        "analysis",
        "from_stage",
        "to_stage",
        "creator",
    ]

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("analysis", "from_stage", "to_stage", "creator")
        )


@admin.register(AnalysisDynamicField)
class AnalysisDynamicFieldAdmin(admin.ModelAdmin):
    list_display = [
        "name",
        "company",
        "type",
        "analysis_score",
        "created_at",
    ]
    list_filter = [
        "company",
        "type",
        "created_at",
    ]
    search_fields = [
        "name",
        "company__name",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": ("name", "company", "type", "analysis_score"),
            },
        ),
        (
            _("Field Configuration"),
            {
                "fields": ("select_options", "max_length"),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": ("created_at", "updated_at"),
            },
        ),
    )
    autocomplete_fields = [
        "company",
    ]

    def get_queryset(self, request):
        return super().get_queryset(request).select_related("company")


@admin.register(AnalysisDynamicFieldValue)
class AnalysisDynamicFieldValueAdmin(admin.ModelAdmin):
    list_display = [
        "analysis",
        "field",
        "value",
        "creator",
        "created_at",
    ]
    list_filter = [
        "analysis__company",
        "field",
        "creator",
        "created_at",
    ]
    search_fields = [
        "analysis__number",
        "field__name",
        "value",
        "creator__",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": ("analysis", "field", "value", "creator"),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": ("created_at", "updated_at"),
            },
        ),
    )
    autocomplete_fields = [
        "analysis",
        "field",
        "creator",
    ]

    def get_queryset(self, request):
        return (
            super().get_queryset(request).select_related("analysis", "field", "creator")
        )


@admin.register(AnalysisAttachment)
class AnalysisAttachmentAdmin(admin.ModelAdmin):
    list_display = [
        "name",
        "analysis",
        "file",
        "created_at",
    ]
    list_filter = [
        "analysis__company",
        "created_at",
    ]
    search_fields = [
        "name",
        "analysis__number",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": ("name", "file", "analysis"),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": ("created_at", "updated_at"),
            },
        ),
    )
    autocomplete_fields = [
        "analysis",
    ]

    def get_queryset(self, request):
        return super().get_queryset(request).select_related("analysis")


@admin.register(AnalysisResponsibility)
class AnalysisResponsibilityAdmin(admin.ModelAdmin):
    list_display = [
        "analysis",
        "user",
        "creator",
        "created_at",
    ]
    list_filter = [
        "analysis__company",
        "user",
        "creator",
        "created_at",
    ]
    search_fields = [
        "analysis__number",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": ("analysis", "user", "creator"),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": ("created_at", "updated_at"),
            },
        ),
    )
    autocomplete_fields = [
        "analysis",
        "user",
        "creator",
    ]

    def get_queryset(self, request):
        return (
            super().get_queryset(request).select_related("analysis", "user", "creator")
        )


@admin.register(AnalysisPartnership)
class AnalysisPartnershipAdmin(admin.ModelAdmin):
    list_display = [
        "analysis",
        "company_partner",
        "get_responsible_contacts",
        "creator",
        "created_at",
    ]
    list_filter = [
        "analysis__company",
        "company_partner",
        "creator",
        "created_at",
    ]
    search_fields = [
        "analysis__number",
        "company_partner__name",
        # Assuming CompanyPartnerContact has a 'name' field
        "responsible_contacts__name",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "analysis",
                    "company_partner",
                    "responsible_contacts",
                    "creator",
                ),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": ("created_at", "updated_at"),
            },
        ),
    )
    autocomplete_fields = [
        "analysis",
        "company_partner",
        "responsible_contacts",
        "creator",
    ]

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("analysis", "company_partner", "creator")
            .prefetch_related("responsible_contacts")
        )

    @admin.display(description=_("Responsible Contacts"))
    def get_responsible_contacts(self, obj):
        return ", ".join([contact.name for contact in obj.responsible_contacts.all()])


@admin.register(AnalysisApplication)
class AnalysisApplicationAdmin(admin.ModelAdmin):
    list_display = [
        "analysis",
        "customer",
        "creator",
        "created_at",
    ]
    list_filter = [
        "analysis__company",
        "customer",
        "creator",
        "created_at",
    ]
    search_fields = [
        "analysis__number",
        "customer__name",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": ("analysis", "customer", "creator"),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": ("created_at", "updated_at"),
            },
        ),
    )
    autocomplete_fields = [
        "analysis",
        "customer",
        "creator",
    ]

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("analysis", "customer", "creator")
        )
