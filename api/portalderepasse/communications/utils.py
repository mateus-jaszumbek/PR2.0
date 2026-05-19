import smtplib
from typing import Literal

from django.core.mail import send_mail
from django.template.loader import get_template
from django.template.loader import render_to_string

from portalderepasse.analysis.models import Analysis
from portalderepasse.analysis.models import AnalysisLog
from portalderepasse.communications.models import Communication
from portalderepasse.contracts.models import Contract
from portalderepasse.contracts.models import ContractLog
from portalderepasse.utils.zapi_whatsapp_integration import send_whatsapp
from portalderepasse.workflow.models import WorkflowStage


def send_module_step_communications(
    current_log: AnalysisLog | ContractLog,
    module: Literal["contract", "analysis"],
):
    for communication in current_log.to_stage.communications.all():
        if communication.is_active:
            send_communication(
                communication,
                getattr(current_log, module),
                current_log.to_stage,
            )


def send_communication(
    communication: Communication,
    module: Analysis | Contract,
    current_stage: WorkflowStage,
):
    if communication.is_email_active:
        send_email_communication(communication, module, current_stage.name)

    if communication.is_whatsapp_active:
        send_whatsapp_communication(communication, module)


def send_email_communication(
    communication: Communication,
    module: Analysis | Contract,
    subject: str,
):
    context = {
        "email_body": communication.email_body,
        "company_logo": (
            communication.company.logo.url
            if getattr(communication.company, "logo", None)
            else None
        ),
        "company_name": communication.company.display_name
        or communication.company.full_name,
    }

    html_message = get_template("emails/communications/communication_base.html").render(
        context,
    )
    message = render_to_string("emails/communications/communication_base.txt", context)

    if communication.send_to_client:
        for customer in module.customers.all():
            if customer.email:
                try:
                    send_mail(
                        subject=subject,
                        recipient_list=[customer.email],
                        fail_silently=False,
                        from_email=None,
                        message=message,
                        html_message=html_message,
                    )
                except smtplib.SMTPException:
                    # TODO: Check with team : Add logic here to deal with smtp exception
                    pass

    if communication.send_to_responsible:
        for responsible in module.responsible_users.all():
            if responsible.email:
                try:
                    send_mail(
                        subject=subject,
                        recipient_list=[responsible.email],
                        fail_silently=False,
                        from_email=None,
                        message=message,
                        html_message=html_message,
                    )
                except smtplib.SMTPException:
                    # TODO: Check with team : Add logic here to deal with smtp exception
                    pass

    if communication.send_to_partner:
        for partner in module.company_partners.all():
            for contact in partner.contacts.all():
                if contact.email:
                    try:
                        send_mail(
                            subject=subject,
                            recipient_list=[contact.email],
                            fail_silently=False,
                            from_email=None,
                            message=message,
                            html_message=html_message,
                        )
                    except smtplib.SMTPException:
                        # TODO: Check with team : Add logic here
                        #  to deal with smtp exception
                        pass


def send_whatsapp_communication(
    communication: Communication,
    module: Analysis | Contract,
):
    if communication.send_to_client:
        for customer in module.customers.all():
            if customer.phone:
                send_whatsapp(customer.phone, communication)

    if communication.send_to_responsible:
        for responsible in module.responsible_users.all():
            if responsible.phone:
                send_whatsapp(responsible.phone, communication)

    if communication.send_to_partner:
        for partner in module.company_partners.all():
            for contact in partner.contacts.all():
                if contact.phone:
                    send_whatsapp(contact.phone, communication)


def is_email_communication_active(code: str, company=None, is_mandatory=False):
    try:
        communication = Communication.objects.get(
            code=code,
            is_mandatory=is_mandatory,
            company=company,
        )
        return communication.is_active and communication.is_email_active
    except Communication.DoesNotExist:
        return False
