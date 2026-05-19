from django.contrib import admin
from django.utils.translation import gettext_lazy as _

from portalderepasse.contracts.models import Contract
from portalderepasse.contracts.models import ContractAccountability
from portalderepasse.contracts.models import ContractApplication
from portalderepasse.contracts.models import ContractAttachment
from portalderepasse.contracts.models import ContractDynamicField
from portalderepasse.contracts.models import ContractDynamicFieldValue
from portalderepasse.contracts.models import ContractLog
from portalderepasse.contracts.models import ContractPartnership
from portalderepasse.contracts.models import ContractResponsibility
from portalderepasse.dynamic_fields.models import DynamicField


class ContractApplicationInline(admin.TabularInline):
    model = ContractApplication
    extra = 1
    autocomplete_fields = ["customer", "creator"]
    readonly_fields = ["created_at", "updated_at"]


class ContractResponsibilityInline(admin.TabularInline):
    model = ContractResponsibility
    extra = 1
    autocomplete_fields = ["user", "creator"]
    readonly_fields = ["created_at", "updated_at"]


class ContractPartnershipInline(admin.TabularInline):
    model = ContractPartnership
    extra = 1
    autocomplete_fields = ["company_partner", "creator", "responsible_contacts"]
    readonly_fields = ["created_at", "updated_at"]


class ContractLogInline(admin.TabularInline):
    model = ContractLog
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
        # Optional: prevent adding new logs from
        # inline if you want to use the separate admin
        return False

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("from_stage", "to_stage", "creator")
        )


@admin.register(Contract)
class ContractAdmin(admin.ModelAdmin):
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
                    "unrequired_dynamic_fields",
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
        ContractApplicationInline,
        ContractResponsibilityInline,
        ContractPartnershipInline,
        ContractLogInline,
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
                    module__in=["customers", "contracts"],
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


@admin.register(ContractDynamicField)
class ContractDynamicFieldAdmin(admin.ModelAdmin):
    list_display = [
        "name",
        "company",
        "type",
        "contract_number",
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
        "contract_number",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": ("name", "company", "type", "contract_number"),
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


@admin.register(ContractDynamicFieldValue)
class ContractDynamicFieldValueAdmin(admin.ModelAdmin):
    list_display = [
        "contract",
        "field",
        "value",
        "creator",
        "created_at",
    ]
    list_filter = [
        "contract__company",
        "field",
        "creator",
        "created_at",
    ]
    search_fields = [
        "contract__number",
        "field__name",
        "value",
        "creator__username",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": ("contract", "field", "value", "creator"),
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
        "contract",
        "field",
        "creator",
    ]

    def get_queryset(self, request):
        return (
            super().get_queryset(request).select_related("contract", "field", "creator")
        )


@admin.register(ContractAttachment)
class ContractAttachmentAdmin(admin.ModelAdmin):
    list_display = [
        "name",
        "contract",
        "file",
        "created_at",
    ]
    list_filter = [
        "contract__company",
        "created_at",
    ]
    search_fields = [
        "name",
        "contract__number",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": ("name", "file", "contract"),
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
        "contract",
    ]

    def get_queryset(self, request):
        return super().get_queryset(request).select_related("contract")


@admin.register(ContractResponsibility)
class ContractResponsibilityAdmin(admin.ModelAdmin):
    list_display = [
        "contract",
        "user",
        "creator",
        "created_at",
    ]
    list_filter = [
        "contract__company",
        "user",
        "creator",
        "created_at",
    ]
    search_fields = [
        "contract__number",
    ]
    readonly_fields = [
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            None,
            {
                "fields": ("contract", "user", "creator"),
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
        "contract",
        "user",
        "creator",
    ]

    def get_queryset(self, request):
        return (
            super().get_queryset(request).select_related("contract", "user", "creator")
        )


@admin.register(ContractPartnership)
class ContractPartnershipAdmin(admin.ModelAdmin):
    list_display = [
        "contract",
        "company_partner",
        "get_responsible_contacts",
        "creator",
        "created_at",
    ]
    list_filter = [
        "contract__company",
        "company_partner",
        "creator",
        "created_at",
    ]
    search_fields = [
        "contract__number",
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
                    "contract",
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
        "contract",
        "company_partner",
        "responsible_contacts",
        "creator",
    ]

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("contract", "company_partner", "creator")
            .prefetch_related("responsible_contacts")
        )

    @admin.display(description=_("Responsible Contacts"))
    def get_responsible_contacts(self, obj):
        return ", ".join([contact.name for contact in obj.responsible_contacts.all()])


@admin.register(ContractApplication)
class ContractApplicationAdmin(admin.ModelAdmin):
    list_display = [
        "contract",
        "customer",
        "creator",
        "created_at",
    ]
    list_filter = [
        "contract__company",
        "customer",
        "creator",
        "created_at",
    ]
    search_fields = [
        "contract__number",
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
                "fields": ("contract", "customer", "creator"),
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
        "contract",
        "customer",
        "creator",
    ]

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("contract", "customer", "creator")
        )


@admin.register(ContractAccountability)
class ContractAccountabilityAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "type",
        "date",
        "source",
        "value_cents",
        "contract",
        "creator",
        "created_at",
    )
    list_filter = ("type", "source", "date", "contract__company")
    search_fields = ("description", "contract__number")
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "type",
                    "date",
                    "source",
                    "description",
                    "value_cents",
                    "contract",
                ),
            },
        ),
        (
            _("Audit Information"),
            {
                "fields": ("creator", "created_at", "updated_at"),
                "classes": ("collapse",),
            },
        ),
    )
