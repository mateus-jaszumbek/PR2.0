from django import forms
from django.contrib import admin
from django.utils.translation import gettext_lazy as _

from .models import WorkflowGroup
from .models import WorkflowGroupTemplate
from .models import WorkflowStage
from .models import WorkflowStageTemplate


class WorkflowStageTemplateForm(forms.ModelForm):
    class Meta:
        model = WorkflowStageTemplate
        exclude = ["module", "creator"]


class WorkflowStageTemplateInline(admin.TabularInline):
    model = WorkflowStageTemplate
    form = WorkflowStageTemplateForm
    extra = 0
    fields = (
        "name",
        "position",
        "description",
        "deadline_days",
        "progress_percent",
        "validations",
        "communications",
        "group_template",
    )


class WorkflowStageForm(forms.ModelForm):
    class Meta:
        model = WorkflowStage
        exclude = ["module", "creator", "company"]


class WorkflowStageInline(admin.TabularInline):
    model = WorkflowStage
    form = WorkflowStageForm
    extra = 0
    fields = (
        "name",
        "position",
        "description",
        "deadline_days",
        "progress_percent",
        "validations",
        "communications",
        "group",
    )


@admin.register(WorkflowGroupTemplate)
class WorkflowGroupTemplateAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "position",
        "module",
        "is_active",
        "creator",
        "created_at",
    )
    list_filter = (
        "module",
        "is_active",
    )
    search_fields = ("name",)
    readonly_fields = (
        "created_at",
        "updated_at",
    )
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "name",
                    "position",
                    "module",
                    "is_active",
                    "creator",
                ),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": (
                    "created_at",
                    "updated_at",
                ),
            },
        ),
    )
    inlines = [WorkflowStageTemplateInline]

    def save_formset(self, request, form, formset, change):
        instances = formset.save(commit=False)
        for obj in formset.deleted_objects:
            obj.delete()
        for instance in instances:
            if isinstance(instance, WorkflowStageTemplate):
                if not instance.creator:
                    instance.creator = request.user
                instance.clean()  # Sets module if not set
            instance.save()
        formset.save_m2m()


@admin.register(WorkflowGroup)
class WorkflowGroupAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "position",
        "company",
        "module",
        "is_active",
        "creator",
        "created_at",
    )
    list_filter = (
        "company",
        "module",
        "is_active",
    )
    search_fields = ("name",)
    readonly_fields = (
        "created_at",
        "updated_at",
    )
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "company",
                    "name",
                    "template",
                    "position",
                    "module",
                    "is_active",
                    "creator",
                ),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": (
                    "created_at",
                    "updated_at",
                ),
            },
        ),
    )
    inlines = [WorkflowStageInline]

    def save_formset(self, request, form, formset, change):
        instances = formset.save(commit=False)
        for obj in formset.deleted_objects:
            obj.delete()
        for instance in instances:
            if isinstance(instance, WorkflowStage):
                if not instance.company:
                    instance.company = form.instance.company
                if not instance.creator:
                    instance.creator = request.user
                instance.clean()  # Sets module if not set
            instance.save()
        formset.save_m2m()


@admin.register(WorkflowStageTemplate)
class WorkflowStageTemplateAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "position",
        "group_template",
        "module",
        "deadline_days",
        "progress_percent",
        "creator",
        "created_at",
    )
    list_filter = ("module",)
    search_fields = ("name",)
    readonly_fields = (
        "created_at",
        "updated_at",
    )
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "name",
                    "position",
                    "description",
                    "deadline_days",
                    "progress_percent",
                    "validations",
                    "communications",
                    "module",
                    "group_template",
                    "creator",
                ),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": (
                    "created_at",
                    "updated_at",
                ),
            },
        ),
    )


@admin.register(WorkflowStage)
class WorkflowStageAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "position",
        "group",
        "module",
        "deadline_days",
        "progress_percent",
        "creator",
        "created_at",
    )
    list_filter = (
        "company",
        "module",
    )
    search_fields = ("name",)
    readonly_fields = (
        "created_at",
        "updated_at",
    )
    fieldsets = (
        (
            None,
            {
                "fields": (
                    "company",
                    "name",
                    "position",
                    "description",
                    "deadline_days",
                    "progress_percent",
                    "validations",
                    "communications",
                    "template",
                    "module",
                    "group",
                    "creator",
                ),
            },
        ),
        (
            _("Timestamps"),
            {
                "fields": (
                    "created_at",
                    "updated_at",
                ),
            },
        ),
    )
