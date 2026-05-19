from django.db.models import Q
from django.utils.translation import gettext_lazy as _
from rest_framework.exceptions import ValidationError

from portalderepasse.workflow.models import WorkflowGroup
from portalderepasse.workflow.models import WorkflowStage


def validate_communications_belong_to_company(user, communications=None):
    if communications is None:
        communications = []

    invalid = [
        communication.name
        for communication in communications
        if user.membership.company_id != communication.company_id
    ]

    if invalid:
        error_message = _(
            "The following communications do not belong "
            "to your company: {communication_names}",
        ).format(communication_names=", ".join(map(str, invalid)))

        raise ValidationError({"detail": error_message})


def validate_workflow_group_unique(*, company, module, name, instance=None):
    condition = Q(company=company) & Q(module=module) & Q(name=name)
    if instance is not None:
        condition &= ~Q(pk=instance.pk)

    try:
        WorkflowGroup.objects.get(condition)
        raise ValidationError(
            _("A group with this name already exists in this module."),
        )
    except WorkflowGroup.DoesNotExist:
        return
    except WorkflowGroup.MultipleObjectsReturned:
        raise ValidationError(
            _("A group with this name already exists in this module."),
        )


def validate_workflow_stage_unique(*, company, module, name, instance=None):
    condition = Q(company=company) & Q(module=module) & Q(name=name)
    if instance is not None:
        condition &= ~Q(pk=instance.pk)

    try:
        WorkflowStage.objects.get(condition)
        raise ValidationError(
            _("A stage with this name already exists in this module."),
        )
    except WorkflowStage.DoesNotExist:
        return
    except WorkflowStage.MultipleObjectsReturned:
        raise ValidationError(
            _("A stage with this name already exists in this module."),
        )


def validate_workflow_stage_belong_to_company(
    stage,
    company,
    module=None,
):
    if stage.company_id != company.id:
        raise ValidationError(
            {
                "detail": _(
                    "The workflow stage {stage_name} do not belong to your company",
                ).format(stage_name=stage.name),
            },
        )

    if module and stage.module != module:
        if module and stage.module != module:
            raise ValidationError(
                {
                    "detail": _(
                        "The workflow stage '{stage_name}' "
                        "must belong to the '{module}' module.",
                    ).format(stage_name=stage.name, module=module),
                },
            )
