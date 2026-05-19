from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db.models import Q

from portalderepasse.analysis.models import AnalysisLog
from portalderepasse.communications.models import Communication
from portalderepasse.communications.models import CommunicationTemplate
from portalderepasse.contracts.models import ContractLog
from portalderepasse.workflow.models import WorkflowGroup
from portalderepasse.workflow.models import WorkflowGroupTemplate
from portalderepasse.workflow.models import WorkflowStage
from portalderepasse.workflow.models import WorkflowStageTemplate
from portalderepasse.workflow.utils.workflow_template_sync import (
    sync_workflow_templates,
)


class Command(BaseCommand):
    help = "Populate all workflow templates and create them for all companies"

    def handle(self, *args, **options):
        delete_all_templates()
        self.stdout.write("Templates deleted")

        populate_analyse_template()
        self.stdout.write("Analysis templates created")

        populate_contract_template()
        self.stdout.write("Contract templates created")

        sync_workflow_templates()
        self.stdout.write("Dynamic templates synchronized")


def delete_all_templates():
    communication_query = Q(is_mandatory=False) & Q(is_staff_communication=False)
    Communication.objects.filter(
        Q(company__isnull=False) & communication_query,
    ).delete()
    CommunicationTemplate.objects.filter(communication_query).delete()

    AnalysisLog.objects.all().delete()
    ContractLog.objects.all().delete()

    WorkflowStage.objects.all().delete()
    WorkflowGroup.objects.all().delete()
    WorkflowStageTemplate.objects.all().delete()
    WorkflowGroupTemplate.objects.all().delete()


def populate_analyse_template():
    user_model = get_user_model()
    creator = user_model.objects.filter(is_staff=True).first()

    def create_analysis_stages():
        group = WorkflowGroupTemplate.objects.create(
            name="Análise",
            code="analysis",
            module="analysis",
            position=1,
            creator=creator,
        )

        new_analysis_communication = CommunicationTemplate.objects.create(
            name="Nova análise",
            code="new-analysis",
            module="analysis",
            description="Notificação enviada para o cliente "
            "ao cadastrar uma nova análise",
            is_active=True,
            is_mandatory=False,
            is_whatsapp_supported=True,
            is_whatsapp_active=True,
            whatsapp_body="",
            is_email_supported=True,
            is_email_active=True,
            email_body="",
            send_to_client=True,
            creator=creator,
        )

        new_analysis_stage = WorkflowStageTemplate.objects.create(
            group_template=group,
            module="analysis",
            name="Nova",
            code="new",
            position=1,
            creator=creator,
            deadline_days=7,
            progress_percent=1,
        )

        new_analysis_stage.communications.add(new_analysis_communication)

        WorkflowStageTemplate.objects.create(
            group_template=group,
            module="analysis",
            name="Em análise",
            code="under-review",
            position=2,
            creator=creator,
            deadline_days=7,
            progress_percent=30,
        )
        WorkflowStageTemplate.objects.create(
            group_template=group,
            module="analysis",
            name="Agendado com o cliente",
            code="scheduled-with-customer",
            position=3,
            creator=creator,
            deadline_days=7,
            progress_percent=50,
        )
        WorkflowStageTemplate.objects.create(
            group_template=group,
            module="analysis",
            name="Com pendência",
            code="with-pending-issues",
            position=4,
            creator=creator,
            deadline_days=7,
            progress_percent=70,
        )
        WorkflowStageTemplate.objects.create(
            group_template=group,
            module="analysis",
            name="Reprovada",
            code="rejected",
            position=5,
            creator=creator,
            deadline_days=7,
            progress_percent=100,
        )
        WorkflowStageTemplate.objects.create(
            group_template=group,
            module="analysis",
            name="Aprovada",
            code="approved",
            position=6,
            creator=creator,
            deadline_days=7,
            progress_percent=100,
        )
        WorkflowStageTemplate.objects.create(
            group_template=group,
            module="analysis",
            name="Aprovada condicional",
            code="approved-conditional",
            position=7,
            creator=creator,
            deadline_days=7,
            progress_percent=100,
        )
        WorkflowStageTemplate.objects.create(
            group_template=group,
            module="analysis",
            name="Cancelada",
            code="canceled",
            position=8,
            creator=creator,
            deadline_days=7,
            progress_percent=100,
        )
        WorkflowStageTemplate.objects.create(
            group_template=group,
            module="analysis",
            name="Migrada",
            code="migrated",
            position=9,
            creator=creator,
            deadline_days=0,
            progress_percent=100,
        )

    create_analysis_stages()


def populate_contract_template():
    user_model = get_user_model()
    creator = user_model.objects.filter(is_staff=True).first()

    groups_data = [
        {
            "name": "Não aptos",
            "code": "not-suitable",
            "module": "contracts",
            "position": 1,
            "stages": [
                {
                    "name": "Não localizado",
                    "code": "not-located",
                    "position": 1,
                    "deadline_days": 5,
                    "progress_percent": 2,
                },
                {
                    "name": "Cliente de outro correspondente",
                    "code": "another-correspondent-customer",
                    "position": 2,
                    "deadline_days": 5,
                    "progress_percent": 5,
                },
                {
                    "name": "Cliente com restrição",
                    "code": "customer-with-restriction",
                    "position": 3,
                    "deadline_days": 15,
                    "progress_percent": 8,
                },
                {
                    "name": "Quitação direta c/ construtora",
                    "code": "direct-discharge-with-construction-company",
                    "position": 4,
                    "deadline_days": 5,
                    "progress_percent": 11,
                },
                {
                    "name": "Aguardando liberação do imóvel",
                    "code": "waiting-property-release",
                    "position": 5,
                    "deadline_days": 5,
                    "progress_percent": 13,
                },
                {
                    "name": "Aguardando definição",
                    "code": "waiting-definition",
                    "position": 6,
                    "deadline_days": 15,
                    "progress_percent": 15,
                },
                {
                    "name": "Renda insuficiente",
                    "code": "insufficient-income",
                    "position": 7,
                    "deadline_days": 5,
                    "progress_percent": 17,
                },
                {
                    "name": "Cliente quer distratar",
                    "code": "customer-wants-to-distract",
                    "position": 8,
                    "deadline_days": 5,
                    "progress_percent": 18,
                },
                {
                    "name": "Cliente com crédito reprovado",
                    "code": "customer-with-rejected-credit",
                    "position": 9,
                    "deadline_days": 5,
                    "progress_percent": 19,
                },
            ],
        },
        {
            "name": "Atendimento",
            "code": "customer-service",
            "module": "contracts",
            "position": 2,
            "stages": [
                {
                    "name": "Não agendado",
                    "code": "unscheduled",
                    "position": 1,
                    "deadline_days": 1,
                    "progress_percent": 20,
                },
                {
                    "name": "Cliente agendado",
                    "code": "scheduled-customer",
                    "position": 2,
                    "deadline_days": 1,
                    "progress_percent": 22,
                },
                {
                    "name": "Aguardando documentação",
                    "code": "waiting-documentation",
                    "position": 3,
                    "deadline_days": 3,
                    "progress_percent": 25,
                },
                {
                    "name": "Entrega parcial",
                    "code": "partial-delivery",
                    "position": 4,
                    "deadline_days": 4,
                    "progress_percent": 26,
                },
                {
                    "name": "Montando processo",
                    "code": "mounting-process",
                    "position": 5,
                    "deadline_days": 3,
                    "progress_percent": 27,
                },
                {
                    "name": "Montando com pendência",
                    "code": "mounting-pending-issues",
                    "position": 6,
                    "deadline_days": 5,
                    "progress_percent": 30,
                },
                {
                    "name": "Cadastro Caixa",
                    "code": "caixa-registration",
                    "position": 7,
                    "deadline_days": 2,
                    "progress_percent": 32,
                },
                {
                    "name": "Processo em conferência",
                    "code": "process-in-conference",
                    "position": 8,
                    "deadline_days": 1,
                    "progress_percent": 33,
                },
                {
                    "name": "Processo pronto",
                    "code": "process-finished",
                    "position": 9,
                    "deadline_days": 2,
                    "progress_percent": 36,
                },
                {
                    "name": "Regularizando pendência",
                    "code": "regulating-pending-issues",
                    "position": 10,
                    "deadline_days": 15,
                    "progress_percent": 38,
                },
            ],
        },
        {
            "name": "Em aprovação",
            "code": "approving",
            "module": "contracts",
            "position": 3,
            "stages": [
                {
                    "name": "Em avaliação de risco",
                    "code": "in-risk-assessment",
                    "position": 1,
                    "deadline_days": 2,
                    "progress_percent": 40,
                },
                {
                    "name": "Avaliação condicionada",
                    "code": "assessment-conditional",
                    "position": 2,
                    "deadline_days": 2,
                    "progress_percent": 41,
                },
                {
                    "name": "Avaliação reprovada",
                    "code": "rejected-assessment",
                    "position": 3,
                    "deadline_days": 2,
                    "progress_percent": 44,
                },
                {
                    "name": "Portal",
                    "code": "portal",
                    "position": 4,
                    "deadline_days": 2,
                    "progress_percent": 46,
                },
                {
                    "name": "Portal com pendência",
                    "code": "portal-with-pending-issues",
                    "position": 5,
                    "deadline_days": 3,
                    "progress_percent": 48,
                },
                {
                    "name": "Aguardando assinatura proposta",
                    "code": "waiting-proposed-signature",
                    "position": 6,
                    "deadline_days": 5,
                    "progress_percent": 51,
                },
                {
                    "name": "Conferência final",
                    "code": "final-check",
                    "position": 7,
                    "deadline_days": 2,
                    "progress_percent": 52,
                },
                {
                    "name": "Crítica Sistema Caixa",
                    "code": "caixa-system-critic",
                    "position": 8,
                    "deadline_days": 1,
                    "progress_percent": 55,
                },
                {
                    "name": "Aguardando ressarcimento FGTS",
                    "code": "waiting-fgts-reimbursement",
                    "position": 9,
                    "deadline_days": 2,
                    "progress_percent": 56,
                },
                {
                    "name": "Aguardando envio GIRET",
                    "code": "waiting-giret-send",
                    "position": 10,
                    "deadline_days": 1,
                    "progress_percent": 57,
                },
                {
                    "name": "Alteração de tabela SAM/PRICE",
                    "code": "table-sam-price-change",
                    "position": 11,
                    "deadline_days": 3,
                    "progress_percent": 58,
                },
                {
                    "name": "Aguardando cancelamento agência",
                    "code": "waiting-agency-to-cancel",
                    "position": 12,
                    "deadline_days": 3,
                    "progress_percent": 59,
                },
            ],
        },
        {
            "name": "Assinatura",
            "code": "signature",
            "module": "contracts",
            "position": 4,
            "stages": [
                {
                    "name": "Em análise GIRET",
                    "code": "giret-analysing",
                    "position": 1,
                    "deadline_days": 5,
                    "progress_percent": 60,
                },
                {
                    "name": "Enviado à agência - diferenciado",
                    "code": "sending-to-agency-different",
                    "position": 2,
                    "deadline_days": 5,
                    "progress_percent": 62,
                },
                {
                    "name": "Processo conforme",
                    "code": "process-accordingly",
                    "position": 3,
                    "deadline_days": 1,
                    "progress_percent": 65,
                },
                {
                    "name": "Processo inconforme",
                    "code": "process-not-accordingly",
                    "position": 4,
                    "deadline_days": 2,
                    "progress_percent": 68,
                },
                {
                    "name": "Aguardando minuta do Banco",
                    "code": "waiting-bank-draft",
                    "position": 5,
                    "deadline_days": 3,
                    "progress_percent": 70,
                },
                {
                    "name": "Aguardando assinatura contrato",
                    "code": "waiting-contract-signature",
                    "position": 6,
                    "deadline_days": 1,
                    "progress_percent": 71,
                },
            ],
        },
        {
            "name": "Registro",
            "code": "register",
            "module": "contracts",
            "position": 5,
            "stages": [
                {
                    "name": "Contrato assinado",
                    "code": "contract-signed",
                    "position": 1,
                    "deadline_days": 1,
                    "progress_percent": 75,
                },
                {
                    "name": "Processo de registro",
                    "code": "register-process",
                    "position": 2,
                    "deadline_days": 30,
                    "progress_percent": 80,
                },
                {
                    "name": "Aguardando envio agência",
                    "code": "waiting-agency-sent",
                    "position": 3,
                    "deadline_days": 2,
                    "progress_percent": 85,
                },
                {
                    "name": "Registro Prenotado",
                    "code": "reserved-register",
                    "position": 4,
                    "deadline_days": 5,
                    "progress_percent": 90,
                },
                {
                    "name": "Liberação de recursos",
                    "code": "resource-release",
                    "position": 5,
                    "deadline_days": 7,
                    "progress_percent": 98,
                },
            ],
        },
        {
            "name": "Fora de repasse",
            "code": "out-of-transfer",
            "module": "contracts",
            "position": 6,
            "stages": [
                {
                    "name": "Distratado",
                    "code": "distracted",
                    "position": 1,
                    "deadline_days": 1,
                    "progress_percent": 98,
                },
                {
                    "name": "Financiamento concluído",
                    "code": "finished-financing",
                    "position": 2,
                    "deadline_days": 1,
                    "progress_percent": 100,
                },
                {
                    "name": "Cessão de Direitos",
                    "code": "assignment-of-rights",
                    "position": 3,
                    "deadline_days": 1,
                    "progress_percent": 97,
                },
            ],
        },
    ]

    for group_data in groups_data:
        group = WorkflowGroupTemplate.objects.create(
            name=group_data["name"],
            code=group_data["code"],
            module=group_data["module"],
            position=group_data["position"],
            creator=creator,
        )
        for stage in group_data["stages"]:
            WorkflowStageTemplate.objects.create(
                group_template=group,
                module=group_data["module"],
                name=stage["name"],
                code=stage["code"],
                position=stage["position"],
                creator=creator,
                deadline_days=stage["deadline_days"],
                progress_percent=stage["progress_percent"],
            )
