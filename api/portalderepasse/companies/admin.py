from django.contrib import admin
from django.utils.html import format_html
from django.utils.translation import gettext_lazy as _

from portalderepasse.companies.models import Branch
from portalderepasse.companies.models import Company
from portalderepasse.companies.models import CompanyInvite
from portalderepasse.companies.models import CompanyModuleCounter
from portalderepasse.companies.models import CompanyPartner
from portalderepasse.companies.models import CompanyPartnerContact
from portalderepasse.companies.models import Membership
from portalderepasse.workflow.models import WorkflowStage


class MembershipInline(admin.TabularInline):
    model = Membership
    extra = 1


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = (
        "display_name",
        "full_name",
        "cnpj",
        "email",
        "phone",
        "creator",
        "created_at",
    )
    list_filter = (
        "country",
        "state",
        "city",
    )
    search_fields = (
        "full_name",
        "display_name",
        "cnpj",
        "cpf",
        "email",
        "phone",
    )
    readonly_fields = (
        "created_at",
        "updated_at",
    )
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "display_name",
                    "full_name",
                    "cnpj",
                    "cpf",
                    "state_registration",
                    "logo",
                ),
            },
        ),
        (
            _("Contact"),
            {
                "fields": (
                    "email",
                    "phone",
                    "alternative_phone",
                    "website_url",
                ),
            },
        ),
        (
            _("Address"),
            {
                "fields": (
                    "zipcode",
                    "street",
                    "number",
                    "complement",
                    "neighbourhood",
                    "city",
                    "state",
                    "country",
                ),
            },
        ),
        (
            _("Metadata"),
            {
                "fields": (
                    "last_analysis_stage",
                    "last_contracts_stage",
                    "creator",
                    "created_at",
                    "updated_at",
                ),
            },
        ),
    )
    inlines = [MembershipInline]

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name in ("last_analysis_stage", "last_contracts_stage"):
            if company_id := request.resolver_match.kwargs.get("object_id"):
                kwargs["queryset"] = WorkflowStage.objects.filter(
                    company__id=company_id,
                    module="analysis"
                    if db_field.name == "last_analysis_stage"
                    else "contracts",
                )
            else:
                kwargs["queryset"] = WorkflowStage.objects.none()

        return super().formfield_for_foreignkey(db_field, request, **kwargs)


@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "user__name",
        "company__full_name",
        "is_admin",
        "own_data_only",
    ]
    list_filter = [
        "company__full_name",
    ]


@admin.register(Branch)
class BranchAdmin(admin.ModelAdmin):
    pass


@admin.register(CompanyInvite)
class CompanyInviteAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "name",
        "email",
        "company",
        "key",
        "invitation_link",
    ]
    list_filter = [
        "company",
        "date_joined",
    ]

    @admin.display(
        description="Invitation Link",
    )
    def invitation_link(self, obj):
        return format_html(
            '<a href="{}" target="_blank">Open Invitation</a>',
            obj.frontend_url,
        )


class CompanyPartnerContactInline(admin.TabularInline):
    model = CompanyPartnerContact
    extra = 0
    autocomplete_fields = ["creator"]
    readonly_fields = ("created_at", "updated_at")


@admin.register(CompanyPartner)
class CompanyPartnerAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "company",
        "partnership_type",
        "email",
        "phone",
        "is_active",
        "created_at",
        "creator",
    )
    list_filter = (
        "partnership_type",
        "is_active",
        "company",
        "created_at",
        "state",
        "country",
    )
    search_fields = (
        "name",
        "cnpj",
        "cpf",
        "email",
        "phone",
        "alternative_phone",
        "city",
        "state",
        "country",
    )
    list_editable = ("is_active",)
    list_per_page = 25
    ordering = ("-created_at",)
    date_hierarchy = "created_at"
    readonly_fields = ("created_at", "updated_at")
    autocomplete_fields = ["company", "creator"]
    inlines = [CompanyPartnerContactInline]

    fieldsets = (
        (
            None,
            {
                "fields": ("company", "name", "partnership_type", "is_active"),
            },
        ),
        (
            "Identification",
            {
                "fields": ("cnpj", "cpf"),
            },
        ),
        (
            "Contact Information",
            {
                "fields": ("email", "phone", "alternative_phone", "website_url"),
            },
        ),
        (
            "Address",
            {
                "fields": ("address", "zipcode", "city", "state", "country"),
            },
        ),
        (
            "Metadata",
            {
                "fields": ("creator", "created_at", "updated_at"),
                "classes": ("collapse",),
            },
        ),
    )

    def get_queryset(self, request):
        return super().get_queryset(request).select_related("company", "creator")


@admin.register(CompanyPartnerContact)
class CompanyPartnerContactAdmin(admin.ModelAdmin):
    list_display = (
        "company_partner",
        "name",
        "email",
        "phone",
        "creator",
        "created_at",
    )
    list_filter = ("created_at",)
    search_fields = ("company_partner__name", "name", "email", "phone")
    autocomplete_fields = ["company_partner", "creator"]
    readonly_fields = ("created_at", "updated_at")

    def get_queryset(self, request):
        return (
            super().get_queryset(request).select_related("company_partner", "creator")
        )


@admin.register(CompanyModuleCounter)
class CompanyModuleCounter(admin.ModelAdmin):
    list_display = (
        "company",
        "module",
        "initial_number",
        "last_number",
        "is_number_locked",
    )
    list_filter = ("company", "module", "last_number")
