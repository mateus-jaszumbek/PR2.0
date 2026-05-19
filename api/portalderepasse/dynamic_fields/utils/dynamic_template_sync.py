# portalderepasse/utils/dynamic_template_sync.py

from django.core.management.base import OutputWrapper
from django.db import transaction

from portalderepasse.companies.models import Company
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.dynamic_fields.models import DynamicFieldGroup
from portalderepasse.dynamic_fields.models import DynamicFieldGroupTemplate
from portalderepasse.dynamic_fields.models import DynamicFieldTab
from portalderepasse.dynamic_fields.models import DynamicFieldTabTemplate
from portalderepasse.dynamic_fields.models import DynamicFieldTemplate


def sync_dynamic_templates(company_id=None, stdout=None, style=None):
    """Main function to sync all templates for one or all companies"""

    def write_output(message, level="INFO"):
        if stdout:
            if isinstance(stdout, OutputWrapper) and style:
                if level == "SUCCESS":
                    stdout.write(style.SUCCESS(message))
                elif level == "WARNING":
                    stdout.write(style.WARNING(message))
                elif level == "ERROR":
                    stdout.write(style.ERROR(message))
                else:
                    stdout.write(message)
            else:
                stdout.write(message)

    try:
        with transaction.atomic():
            if company_id:
                companies = Company.objects.filter(id=company_id)
                if not companies.exists():
                    write_output(f"Company with ID {company_id} not found", "ERROR")
                    return False
            else:
                companies = Company.objects.all()

            for company in companies:
                write_output(f"Processing company: {company}")
                sync_tabs(company, stdout, style)
                sync_groups(company, stdout, style)
                sync_fields(company, stdout, style)

            write_output("Successfully synchronized all dynamic templates", "SUCCESS")
            return True

    except Exception as e:
        write_output(f"Error during synchronization: {e!s}", "ERROR")
        raise


def sync_tabs(company, stdout=None, style=None):
    """Sync DynamicFieldTabTemplate with DynamicFieldTab"""

    def write_output(message, level="INFO"):
        if stdout:
            if isinstance(stdout, OutputWrapper) and style:
                if level == "SUCCESS":
                    stdout.write(style.SUCCESS(message))
                elif level == "WARNING":
                    stdout.write(style.WARNING(message))
                elif level == "ERROR":
                    stdout.write(style.ERROR(message))
                else:
                    stdout.write(message)
            else:
                stdout.write(message)

    tab_templates = DynamicFieldTabTemplate.objects.all()

    for template in tab_templates:
        tab, created = DynamicFieldTab.objects.get_or_create(
            company=company,
            template=template,
            defaults={
                "name": template.name,
                "is_mandatory": template.is_mandatory,
                "is_fixed": template.is_fixed,
                "cannot_have_dynamic_fields": template.cannot_have_dynamic_fields,
                "module": template.module,
                "creator": template.creator,
                "position": template.position,
            },
        )
        if created:
            write_output(f"Created tab '{tab.name}' for company {company}", "SUCCESS")
        else:
            updated = False
            if tab.name != template.name:
                tab.name = template.name
                updated = True
            if tab.is_mandatory != template.is_mandatory:
                tab.is_mandatory = template.is_mandatory
                updated = True
            if tab.is_fixed != template.is_fixed:
                tab.is_fixed = template.is_fixed
                updated = True
            if tab.module != template.module:
                tab.module = template.module
                updated = True
            if tab.position != template.position:
                tab.position = template.position
                updated = True

            if updated:
                tab.save()
                write_output(
                    f"Updated tab '{tab.name}' for company {company}",
                    "WARNING",
                )


def sync_groups(company, stdout=None, style=None):
    """Sync DynamicFieldGroupTemplate with DynamicFieldGroup"""

    def write_output(message, level="INFO"):
        if stdout:
            if isinstance(stdout, OutputWrapper) and style:
                if level == "SUCCESS":
                    stdout.write(style.SUCCESS(message))
                elif level == "WARNING":
                    stdout.write(style.WARNING(message))
                elif level == "ERROR":
                    stdout.write(style.ERROR(message))
                else:
                    stdout.write(message)
            else:
                stdout.write(message)

    group_templates = DynamicFieldGroupTemplate.objects.all()

    for template in group_templates:
        try:
            tab = DynamicFieldTab.objects.get(
                company=company,
                template=template.tab_template,
            )
        except DynamicFieldTab.DoesNotExist:
            write_output(
                f"Skipping group '{template.name}' - corresponding tab "
                f"not found for company {company}",
                "WARNING",
            )
            continue

        group, created = DynamicFieldGroup.objects.get_or_create(
            company=company,
            template=template,
            defaults={
                "name": template.name,
                "is_mandatory": template.is_mandatory,
                "is_fixed": template.is_fixed,
                "creator": template.creator,
                "tab": tab,
                "position": template.position,
            },
        )
        if created:
            write_output(
                f"Created group '{group.name}' for company {company}",
                "SUCCESS",
            )
        else:
            updated = False
            if group.name != template.name:
                group.name = template.name
                updated = True
            if group.is_mandatory != template.is_mandatory:
                group.is_mandatory = group.is_mandatory
                updated = True
            if group.is_fixed != template.is_fixed:
                group.is_fixed = group.is_fixed
                updated = True
            if group.position != template.position:
                group.position = template.position
                updated = True

            if updated:
                group.save()
                write_output(
                    f"Updated group '{group.name}' for company {company}",
                    "WARNING",
                )


def sync_fields(company, stdout=None, style=None):
    """Sync DynamicFieldTemplate with DynamicField"""

    def write_output(message, level="INFO"):
        if stdout:
            if isinstance(stdout, OutputWrapper) and style:
                if level == "SUCCESS":
                    stdout.write(style.SUCCESS(message))
                elif level == "WARNING":
                    stdout.write(style.WARNING(message))
                elif level == "ERROR":
                    stdout.write(style.ERROR(message))
                else:
                    stdout.write(message)
            else:
                stdout.write(message)

    field_templates = DynamicFieldTemplate.objects.all()

    for template in field_templates:
        try:
            tab = DynamicFieldTab.objects.get(
                company=company,
                template=template.tab_template,
            )
        except DynamicFieldTab.DoesNotExist:
            write_output(
                f"Skipping field '{template.name}' "
                f"- corresponding tab not found for company {company}",
                "WARNING",
            )
            continue

        group = None
        if template.group_template:
            try:
                group = DynamicFieldGroup.objects.get(
                    company=company,
                    template=template.group_template,
                )
            except DynamicFieldGroup.DoesNotExist:
                write_output(
                    f"Field '{template.name}' group not found for company {company}",
                    "WARNING",
                )

        field, created = DynamicField.objects.get_or_create(
            company=company,
            template=template,
            defaults={
                "name": template.name,
                "description": template.description,
                "type": template.type,
                "max_length": template.max_length,
                "module": template.module,
                "is_required": template.is_required,
                "select_options": template.select_options,
                "is_list_display": template.is_list_display,
                "columns_count": template.columns_count,
                "position": template.position,
                "tab": tab,
                "group": group,
                "editable": template.editable,
                "is_fixed": template.is_fixed,
                "is_active": template.is_active,
                "dependencies": template.dependencies,
                "creator": template.creator,
            },
        )
        if created:
            write_output(
                f"Created field '{field.name}' for company {company}",
                "SUCCESS",
            )
        else:
            updated = False
            if field.name != template.name:
                field.name = template.name
                updated = True
            if field.description != template.description:
                field.description = template.description
                updated = True
            if field.max_length != template.max_length:
                field.max_length = template.max_length
                updated = True
            if field.module != template.module:
                field.module = template.module
                updated = True
            if field.is_required != template.is_required:
                field.is_required = template.is_required
                updated = True
            if field.is_list_display != template.is_list_display:
                field.is_list_display = template.is_list_display
                updated = True
            if field.columns_count != template.columns_count:
                field.columns_count = template.columns_count
                updated = True
            if field.editable != template.editable:
                field.editable = template.editable
                updated = True
            if field.is_fixed != template.is_fixed:
                field.is_fixed = template.is_fixed
                updated = True
            if field.is_active != template.is_active:
                field.is_active = template.is_active
                updated = True
            if field.dependencies != template.dependencies:
                field.dependencies = template.dependencies
                updated = True

            if updated:
                field.save()
                write_output(
                    f"Updated field '{field.name}' for company {company}",
                    "WARNING",
                )
