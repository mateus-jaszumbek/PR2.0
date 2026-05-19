from django import forms
from django.contrib import admin
from django.core.exceptions import ValidationError

from .models import DynamicField
from .models import DynamicFieldGroup
from .models import DynamicFieldGroupTemplate
from .models import DynamicFieldTab
from .models import DynamicFieldTabTemplate
from .models import DynamicFieldTemplate


# Custom form for DynamicFieldTemplate
class DynamicFieldTemplateForm(forms.ModelForm):
    class Meta:
        model = DynamicFieldTemplate
        fields = "__all__"

    def clean(self):
        cleaned_data = super().clean()
        tab_template = cleaned_data.get("tab_template")
        group_template = cleaned_data.get("group_template")
        module = cleaned_data.get("module")

        # If tab_template is not set but group_template is, infer it
        if not tab_template and group_template:
            cleaned_data["tab_template"] = group_template.tab_template
            tab_template = cleaned_data["tab_template"]

        # Validate tab_template and module consistency
        if tab_template and tab_template.module != module:
            raise ValidationError(
                {"module": "O módulo do campo deve corresponder ao módulo da aba."},
            )

        # Validate group_template and tab_template consistency
        if group_template and tab_template != group_template.tab_template:
            raise ValidationError(
                {"tab_template": "A aba do grupo deve corresponder à aba do campo."},
            )

        return cleaned_data


# Inline for DynamicFieldGroupTemplate to be displayed within DynamicFieldTabTemplate
class DynamicFieldGroupTemplateInline(admin.TabularInline):
    model = DynamicFieldGroupTemplate
    extra = 1
    fields = ("name", "position", "creator", "created_at", "updated_at")
    readonly_fields = ("created_at", "updated_at")
    ordering = ("position",)


# Inline for DynamicFieldTemplate to be displayed within DynamicFieldGroupTemplate
class DynamicFieldTemplateInline(admin.TabularInline):
    model = DynamicFieldTemplate
    form = DynamicFieldTemplateForm  # Use custom form
    extra = 1
    fields = (
        "name",
        "module",
        "is_required",
        "is_list_display",
        "position",
        "columns_count",
        "tab_template",  # Explicitly include tab_template
        "creator",
        "created_at",
        "updated_at",
    )
    readonly_fields = ("created_at", "updated_at")


# Inline for DynamicFieldGroup to be displayed within DynamicFieldTab
class DynamicFieldGroupInline(admin.TabularInline):
    model = DynamicFieldGroup
    extra = 1
    fields = ("name", "position", "creator", "created_at", "updated_at")
    readonly_fields = ("created_at", "updated_at")
    ordering = ("position",)


# Inline for DynamicField to be displayed within DynamicFieldGroup
class DynamicFieldInline(admin.TabularInline):
    model = DynamicField
    extra = 1
    fields = (
        "name",
        "module",
        "is_required",
        "is_list_display",
        "columns_count",
        "creator",
        "created_at",
        "updated_at",
    )
    readonly_fields = ("created_at", "updated_at")


@admin.register(DynamicFieldTabTemplate)
class DynamicFieldTabTemplateAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "module",
        "is_mandatory",
        "position",
        "creator",
        "created_at",
        "updated_at",
    )
    list_filter = ("module", "is_mandatory")
    search_fields = ("name",)
    ordering = ("position", "name")
    inlines = [DynamicFieldGroupTemplateInline]
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            None,
            {
                "fields": ("name", "module", "is_mandatory", "position", "creator"),
            },
        ),
        (
            "Timestamps",
            {
                "fields": ("created_at", "updated_at"),
                "classes": ("collapse",),
            },
        ),
    )


@admin.register(DynamicFieldTab)
class DynamicFieldTabAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "company",
        "module",
        "is_mandatory",
        "position",
        "creator",
        "created_at",
        "updated_at",
    )
    list_filter = ("module", "is_mandatory", "company")
    search_fields = ("name", "company__name")
    ordering = ("position", "name")
    inlines = [DynamicFieldGroupInline]
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "company",
                    "name",
                    "template",
                    "module",
                    "is_mandatory",
                    "position",
                    "creator",
                ),
            },
        ),
        (
            "Timestamps",
            {
                "fields": ("created_at", "updated_at"),
                "classes": ("collapse",),
            },
        ),
    )


@admin.register(DynamicFieldGroupTemplate)
class DynamicFieldGroupTemplateAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "tab_template",
        "is_mandatory",
        "position",
        "creator",
        "created_at",
        "updated_at",
    )
    list_filter = ("tab_template__module", "is_mandatory")
    search_fields = ("name", "tab_template__name")
    ordering = ("position", "name")
    inlines = [DynamicFieldTemplateInline]
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "name",
                    "tab_template",
                    "is_mandatory",
                    "position",
                    "creator",
                ),
            },
        ),
        (
            "Timestamps",
            {
                "fields": ("created_at", "updated_at"),
                "classes": ("collapse",),
            },
        ),
    )

    def get_form(self, request, obj=None, **kwargs):
        return super().get_form(request, obj, **kwargs)


@admin.register(DynamicFieldGroup)
class DynamicFieldGroupAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "company",
        "tab",
        "is_mandatory",
        "position",
        "creator",
        "created_at",
        "updated_at",
    )
    list_filter = ("tab__module", "is_mandatory", "company")
    search_fields = ("name", "tab__name", "company__name")
    ordering = ("position", "name")
    inlines = [DynamicFieldInline]
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "company",
                    "name",
                    "template",
                    "tab",
                    "is_mandatory",
                    "position",
                    "creator",
                ),
            },
        ),
        (
            "Timestamps",
            {
                "fields": ("created_at", "updated_at"),
                "classes": ("collapse",),
            },
        ),
    )


@admin.register(DynamicFieldTemplate)
class DynamicFieldTemplateAdmin(admin.ModelAdmin):
    form = DynamicFieldTemplateForm  # Use custom form
    list_display = (
        "name",
        "module",
        "tab_template",
        "group_template",
        "is_required",
        "is_active",
        "creator",
        "created_at",
        "updated_at",
    )
    list_filter = ("module", "is_required", "is_active", "tab_template__module")
    search_fields = ("name", "tab_template__name", "group_template__name")
    ordering = ("tab_template__position", "group_template__position", "name")
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "name",
                    "module",
                    "tab_template",
                    "group_template",
                    "is_required",
                    "is_active",
                ),
            },
        ),
        (
            "Configuration",
            {
                "fields": (
                    "max_length",
                    "is_list_display",
                    "columns_count",
                    "editable",
                    "dependencies",
                ),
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


@admin.register(DynamicField)
class DynamicFieldAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "type",
        "company",
        "module",
        "tab",
        "group",
        "is_required",
        "is_active",
        "creator",
        "created_at",
        "updated_at",
    )
    list_filter = (
        "module",
        "is_required",
        "is_active",
        "tab__module",
        "company",
        "type",
    )
    search_fields = ("name",)
    ordering = ("tab__position", "group__position", "name")
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "name",
                    "type",
                    "select_options",
                    "template",
                    "company",
                    "module",
                    "tab",
                    "group",
                    "is_required",
                    "is_active",
                ),
            },
        ),
        (
            "Configuration",
            {
                "fields": (
                    "max_length",
                    "default_value",
                    "is_list_display",
                    "columns_count",
                    "editable",
                    "dependencies",
                ),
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

    def get_form(self, request, obj=None, **kwargs):
        return super().get_form(request, obj, **kwargs)
