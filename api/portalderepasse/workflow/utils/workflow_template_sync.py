from django.core.management.base import OutputWrapper
from django.db import transaction

from portalderepasse.communications.models import Communication
from portalderepasse.companies.models import Company
from portalderepasse.workflow.models import WorkflowGroup
from portalderepasse.workflow.models import WorkflowGroupTemplate
from portalderepasse.workflow.models import WorkflowStage
from portalderepasse.workflow.models import WorkflowStageTemplate


def sync_workflow_templates(company_id=None, stdout=None, style=None):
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
                sync_workflow_groups(company, stdout, style)
                sync_workflow_stages(company, stdout, style)

            write_output("Successfully synchronized all workflow templates", "SUCCESS")
            return True

    except Exception as e:
        write_output(f"Error during synchronization: {e!s}", "ERROR")
        raise


def sync_workflow_groups(company, stdout=None, style=None):
    """Sincroniza WorkflowGroupTemplate com WorkflowGroup"""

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

    group_templates = WorkflowGroupTemplate.objects.all()

    for template in group_templates:
        group, created = WorkflowGroup.objects.get_or_create(
            company=company,
            template=template,
            defaults={
                "name": template.name,
                "code": template.code,
                "module": template.module,
                "position": template.position,
                "creator": template.creator,
            },
        )
        if created:
            write_output(
                f"Criado grupo de workflow '{group.name}' para empresa {company}",
                "SUCCESS",
            )
        else:
            updated = False
            if group.name != template.name:
                group.name = template.name
                updated = True
            if group.module != template.module:
                group.module = template.module
                updated = True
            if group.position != template.position:
                group.position = template.position
                updated = True
            if updated:
                group.save()
                write_output(
                    f"Atualizado grupo de workflow "
                    f"'{group.name}' para empresa {company}",
                    "WARNING",
                )


def sync_workflow_stages(company, stdout=None, style=None):
    """Sincroniza WorkflowStageTemplate com WorkflowStage"""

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

    stage_templates = WorkflowStageTemplate.objects.all()

    for template in stage_templates:
        try:
            group = WorkflowGroup.objects.get(
                company=company,
                template=template.group_template,
            )
        except WorkflowGroup.DoesNotExist:
            write_output(
                f"Etapa '{template.name}' ignorada - grupo "
                f"correspondente não encontrado para empresa {company}",
                "WARNING",
            )
            continue

        stage, created = WorkflowStage.objects.get_or_create(
            company=company,
            template=template,
            defaults={
                "name": template.name,
                "code": template.code,
                "module": template.module,
                "position": template.position,
                "creator": template.creator,
                "group": group,
                "deadline_days": template.deadline_days,
                "progress_percent": template.progress_percent,
            },
        )

        for communication_template in template.communications.all():
            communication = Communication.objects.create(
                company=company,
                template=communication_template,
                code=communication_template.code,
                name=communication_template.name,
                module=communication_template.module,
                description=communication_template.description,
                is_active=communication_template.is_active,
                is_mandatory=communication_template.is_mandatory,
                is_whatsapp_supported=communication_template.is_whatsapp_supported,
                is_whatsapp_active=communication_template.is_whatsapp_active,
                whatsapp_body=communication_template.whatsapp_body,
                is_email_supported=communication_template.is_email_supported,
                is_email_active=communication_template.is_email_active,
                email_body=communication_template.email_body,
                send_to_client=communication_template.send_to_client,
                creator=communication_template.creator,
            )
            stage.communications.add(communication)

        if created:
            write_output(
                f"Criada etapa de workflow '{stage.name}' para empresa {company}",
                "SUCCESS",
            )
        else:
            updated = False
            if stage.name != template.name:
                stage.name = template.name
                updated = True
            if stage.code != template.code:
                stage.code = template.code
                updated = True
            if stage.module != template.module:
                stage.module = template.module
                updated = True
            if stage.position != template.position:
                stage.position = template.position
                updated = True
            if stage.deadline_days != template.deadline_days:
                stage.deadline_days = template.deadline_days
                updated = True
            if stage.progress_percent != template.progress_percent:
                stage.progress_percent = template.progress_percent
                updated = True
            if updated:
                stage.save()
                write_output(
                    f"Atualizada etapa de workflow '{stage.name}' "
                    f"para empresa {company}",
                    "WARNING",
                )
