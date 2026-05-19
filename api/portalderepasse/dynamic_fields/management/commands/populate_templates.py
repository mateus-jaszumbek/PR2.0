from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from portalderepasse.analysis.models import Analysis
from portalderepasse.analysis.models import AnalysisAttachment
from portalderepasse.analysis.models import AnalysisDynamicField
from portalderepasse.analysis.models import AnalysisDynamicFieldValue
from portalderepasse.contracts.models import Contract
from portalderepasse.contracts.models import ContractAccountability
from portalderepasse.contracts.models import ContractAttachment
from portalderepasse.contracts.models import ContractDynamicField
from portalderepasse.contracts.models import ContractDynamicFieldValue
from portalderepasse.customers.models import Customer
from portalderepasse.customers.models import CustomerDynamicField
from portalderepasse.customers.models import CustomerDynamicFieldValue
from portalderepasse.documents.models import Document
from portalderepasse.dynamic_fields.models import DynamicField
from portalderepasse.dynamic_fields.models import DynamicFieldGroup
from portalderepasse.dynamic_fields.models import DynamicFieldGroupTemplate
from portalderepasse.dynamic_fields.models import DynamicFieldTab
from portalderepasse.dynamic_fields.models import DynamicFieldTabTemplate
from portalderepasse.dynamic_fields.models import DynamicFieldTemplate
from portalderepasse.dynamic_fields.utils.dynamic_template_sync import (
    sync_dynamic_templates,
)


class Command(BaseCommand):
    help = "Populate all dynamic templates and create them for all companies"

    def handle(self, *args, **options):
        delete_all_templates()
        self.stdout.write("Templates deleted")

        populate_customer_templates()
        self.stdout.write("Customer templates created")

        populate_analyse_template()
        self.stdout.write("Analysis templates created")

        populate_contract_template()
        self.stdout.write("Contract templates created")

        sync_dynamic_templates()
        self.stdout.write("Dynamic templates synchronized")


def delete_all_templates():
    documents = list(Document.objects.all())
    while documents:
        document = documents.pop(0)
        try:
            document.delete()
        except:
            documents.append(document)

    AnalysisAttachment.objects.all().delete()
    AnalysisDynamicFieldValue.objects.all().delete()
    AnalysisDynamicField.objects.all().delete()
    Analysis.objects.all().delete()

    ContractAttachment.objects.all().delete()
    ContractDynamicFieldValue.objects.all().delete()
    ContractDynamicField.objects.all().delete()
    ContractAccountability.objects.all().delete()
    Contract.objects.all().delete()

    CustomerDynamicFieldValue.objects.all().delete()
    CustomerDynamicField.objects.all().delete()
    Customer.objects.all().delete()

    DynamicField.objects.all().delete()
    DynamicFieldGroup.objects.all().delete()
    DynamicFieldTab.objects.all().delete()

    DynamicFieldTemplate.objects.all().delete()
    DynamicFieldGroupTemplate.objects.all().delete()
    DynamicFieldTabTemplate.objects.all().delete()


def populate_customer_templates():
    user_model = get_user_model()
    creator = user_model.objects.filter(is_staff=True).first()

    def create_personal_data_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Dados pessoais",
            creator=creator,
            position=1,
        )

        DynamicFieldTemplate.objects.create(
            name="CPF",
            type="cpf",
            is_required=True,
            is_list_display=True,
            columns_count=1,
            position=1,
            tab_template=tab_data,
            editable=False,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Nome completo",
            type="text",
            is_required=True,
            is_list_display=True,
            columns_count=2,
            position=2,
            tab_template=tab_data,
            editable=False,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data de nascimento",
            type="date",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="RG",
            type="text",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data de emissão RG",
            type="date",
            columns_count=1,
            position=5,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Local de nascimento",
            type="text",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Nacionalidade",
            type="text",
            columns_count=1,
            position=7,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Sexo",
            type="select",
            columns_count=1,
            position=8,
            tab_template=tab_data,
            editable=True,
            creator=creator,
            select_options=["Feminino", "Masculino"],
        )
        DynamicFieldTemplate.objects.create(
            name="Nome do pai",
            type="text",
            columns_count=2,
            position=9,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Nome da mãe",
            type="text",
            columns_count=2,
            position=10,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Profissão",
            type="text",
            columns_count=1,
            position=11,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Escolaridade",
            type="select",
            columns_count=1,
            position=12,
            tab_template=tab_data,
            editable=True,
            creator=creator,
            select_options=[
                "Fundamental",
                "Médio",
                "Técnico",
                "Superior",
                "Pós-graduação",
            ],
        )
        DynamicFieldTemplate.objects.create(
            name="Mídia",
            type="select",
            columns_count=1,
            position=13,
            tab_template=tab_data,
            editable=True,
            creator=creator,
            select_options=[
                "Mídias Sociais",
                "Google",
                "Indicação",
                "Parceiro",
                "Site",
            ],
        )
        DynamicFieldTemplate.objects.create(
            name="CNH",
            type="text",
            columns_count=1,
            position=14,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data de emissão CNH",
            type="date",
            columns_count=1,
            position=15,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data de vencimento CNH",
            type="date",
            columns_count=1,
            position=16,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Estado civil",
            type="select",
            columns_count=1,
            position=17,
            tab_template=tab_data,
            editable=True,
            creator=creator,
            select_options=[
                "Solteiro(a)",
                "Casado(a)",
                "Separado(a)",
                "Divorciado(a)",
                "Viúvo(a)",
            ],
        )
        DynamicFieldTemplate.objects.create(
            name="Regime matrimonial",
            type="select",
            columns_count=2,
            position=18,
            tab_template=tab_data,
            editable=True,
            creator=creator,
            select_options=[
                "Separação total de bens",
                "Comunhão parcial de bens",
                "Comunhão universal de bens",
                "Participação final nos aquestos",
            ],
        )

        group_has_dependents = DynamicFieldGroupTemplate.objects.create(
            name="Possui dependentes?",
            is_mandatory=False,
            creator=creator,
            tab_template=tab_data,
            position=1,
        )
        DynamicFieldTemplate.objects.create(
            name="Quantidade de dependentes",
            type="integer",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=group_has_dependents,
            editable=True,
            creator=creator,
        )

        group_spouse_group = DynamicFieldGroupTemplate.objects.create(
            name="Dados do cônjuge?",
            is_mandatory=False,
            creator=creator,
            tab_template=tab_data,
            position=2,
        )
        DynamicFieldTemplate.objects.create(
            name="CPF do cônjuge",
            type="cpf",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=group_spouse_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Nome completo do cônjuge",
            type="text",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=group_spouse_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data de nascimento do cônjuge",
            type="date",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=group_spouse_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="RG do cônjuge",
            type="text",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=group_spouse_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data de emissão RG do cônjuge",
            type="date",
            columns_count=1,
            position=5,
            tab_template=tab_data,
            group_template=group_spouse_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Local de nascimento do cônjuge",
            type="text",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            group_template=group_spouse_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Nacionalidade do cônjuge",
            type="text",
            columns_count=1,
            position=7,
            tab_template=tab_data,
            group_template=group_spouse_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Sexo do cônjuge",
            type="select",
            columns_count=1,
            position=8,
            tab_template=tab_data,
            group_template=group_spouse_group,
            editable=True,
            creator=creator,
            select_options=["Feminino", "Masculino"],
        )
        DynamicFieldTemplate.objects.create(
            name="Escolaridade do cônjuge",
            type="select",
            columns_count=1,
            position=9,
            tab_template=tab_data,
            group_template=group_spouse_group,
            editable=True,
            creator=creator,
            select_options=[
                "Fundamental",
                "Médio",
                "Técnico",
                "Superior",
                "Pós-graduação",
            ],
        )

    def create_address_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Endereço",
            creator=creator,
            position=2,
        )

        DynamicFieldTemplate.objects.create(
            name="CEP",
            type="text",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Logradouro",
            type="text",
            columns_count=2,
            position=2,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Número",
            type="text",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Complemento",
            type="text",
            columns_count=2,
            position=4,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Bairro",
            type="text",
            is_list_display=True,
            columns_count=1,
            position=5,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Cidade",
            type="text",
            is_list_display=True,
            columns_count=2,
            position=6,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Estado",
            type="text",
            columns_count=1,
            position=7,
            tab_template=tab_data,
            editable=True,
            creator=creator,
        )

    def create_contact_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Contato",
            creator=creator,
            position=3,
        )

        group_principal_contact = DynamicFieldGroupTemplate.objects.create(
            name="Contato principal",
            is_mandatory=True,
            creator=creator,
            tab_template=tab_data,
            position=1,
        )

        DynamicFieldTemplate.objects.create(
            name="Nome",
            type="text",
            columns_count=2,
            position=1,
            tab_template=tab_data,
            group_template=group_principal_contact,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Celular",
            type="phone",
            is_list_display=True,
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=group_principal_contact,
            editable=False,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="E-mail",
            type="email",
            is_list_display=True,
            columns_count=2,
            position=3,
            tab_template=tab_data,
            group_template=group_principal_contact,
            editable=False,
            creator=creator,
        )

    def create_documents_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Documentos",
            creator=creator,
            position=4,
        )

        personal_document_group = DynamicFieldGroupTemplate.objects.create(
            name="Documentos pessoais",
            is_mandatory=True,
            tab_template=tab_data,
            position=1,
            creator=creator,
        )

        DynamicFieldTemplate.objects.create(
            name="Averbação separação ou divórcio",
            type="document",
            columns_count=3,
            position=1,
            tab_template=tab_data,
            group_template=personal_document_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Carta de concessão - Aposentado",
            type="document",
            columns_count=3,
            position=2,
            tab_template=tab_data,
            group_template=personal_document_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Certidão de casamento",
            type="document",
            columns_count=3,
            position=3,
            tab_template=tab_data,
            group_template=personal_document_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Certidão de nascimento",
            type="document",
            columns_count=3,
            position=4,
            tab_template=tab_data,
            group_template=personal_document_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Comprovante de endereço",
            type="document",
            columns_count=3,
            position=5,
            tab_template=tab_data,
            group_template=personal_document_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Cópia CNH",
            type="document",
            columns_count=3,
            position=6,
            tab_template=tab_data,
            group_template=personal_document_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Cópia CPF",
            type="document",
            columns_count=3,
            position=7,
            tab_template=tab_data,
            group_template=personal_document_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Cópia pacto antenupcial",
            type="document",
            columns_count=3,
            position=8,
            tab_template=tab_data,
            group_template=personal_document_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Cópia RG",
            type="document",
            columns_count=3,
            position=9,
            tab_template=tab_data,
            group_template=personal_document_group,
            editable=True,
            creator=creator,
        )

    create_personal_data_tab()
    create_address_tab()
    create_contact_tab()
    create_documents_tab()


def populate_analyse_template():
    user_model = get_user_model()
    creator = user_model.objects.filter(is_staff=True).first()

    def create_fixed_tabs():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Dados",
            is_fixed=True,
            is_mandatory=True,
            module="analysis",
            creator=creator,
            position=1,
        )
        DynamicFieldTemplate.objects.create(
            name="UF",
            module="analysis",
            type="text",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            editable=False,
            is_fixed=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Cidade",
            module="analysis",
            type="text",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            editable=False,
            is_fixed=True,
            creator=creator,
        )
        DynamicFieldTabTemplate.objects.create(
            name="Evolução",
            is_fixed=True,
            is_mandatory=True,
            module="analysis",
            creator=creator,
            position=6,
        )
        DynamicFieldTabTemplate.objects.create(
            name="Anexos",
            is_fixed=True,
            is_mandatory=True,
            module="analysis",
            creator=creator,
            position=7,
        )

    def create_building_data_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Dados do imóvel",
            module="analysis",
            creator=creator,
            position=2,
        )

        building_data_group = DynamicFieldGroupTemplate.objects.create(
            name="Dados do imóvel",
            module="analysis",
            creator=creator,
            tab_template=tab_data,
            position=1,
        )
        DynamicFieldTemplate.objects.create(
            name="Matrícula do RGI",
            module="analysis",
            type="text",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Tipo imóvel",
            module="analysis",
            type="select",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            select_options=[
                "Casa",
                "Apartamento",
                "Terreno",
                "Comercial",
                "Rural",
            ],
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Nome do edifício",
            module="analysis",
            type="text",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="CEP",
            module="analysis",
            type="text",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Logradouro",
            module="analysis",
            type="text",
            columns_count=2,
            position=5,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Bairro",
            module="analysis",
            type="text",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="UF do imóvel",
            module="analysis",
            type="text",
            is_list_display=True,
            columns_count=1,
            position=7,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Cidade do imóvel",
            module="analysis",
            type="text",
            is_list_display=True,
            columns_count=1,
            position=8,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=False,
            creator=creator,
        )

        has_complement_group = DynamicFieldGroupTemplate.objects.create(
            name="Possui complemento?",
            is_mandatory=False,
            module="analysis",
            creator=creator,
            tab_template=tab_data,
            position=2,
        )
        DynamicFieldTemplate.objects.create(
            name="Empreendimento",
            module="analysis",
            type="text",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=has_complement_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Bloco",
            module="analysis",
            type="text",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=has_complement_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Unidade",
            module="analysis",
            type="text",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=has_complement_group,
            editable=True,
            creator=creator,
        )

    def create_credit_analyse_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Análise de crédito",
            module="analysis",
            creator=creator,
            position=3,
        )

        associated_values_group = DynamicFieldGroupTemplate.objects.create(
            name="Valores associados",
            module="analysis",
            creator=creator,
            tab_template=tab_data,
            position=1,
        )
        DynamicFieldTemplate.objects.create(
            name="Data vencimento avaliação",
            module="analysis",
            type="date",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=associated_values_group,
            is_list_display=True,
            editable=False,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data aprovação avaliação",
            module="analysis",
            type="date",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=associated_values_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data da venda",
            module="analysis",
            type="date",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=associated_values_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Tipo de renda",
            module="analysis",
            type="select",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=associated_values_group,
            select_options=[
                "Formal",
                "Informal",
                "Mista",
            ],
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Utilização FGTS?",
            module="analysis",
            type="boolean",
            columns_count=1,
            position=5,
            tab_template=tab_data,
            group_template=associated_values_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Comprovada 36 meses de FGTS?",
            module="analysis",
            type="boolean",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            group_template=associated_values_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Modalidade",
            module="analysis",
            type="select",
            columns_count=1,
            position=7,
            tab_template=tab_data,
            group_template=associated_values_group,
            select_options=[
                "Consórcio",
                "Minha casa minha vida",
                "Price",
                "Pró Cotista",
                "SAC",
                "SBPE",
                "SFH",
                "SFI",
            ],
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Tipo de crédito",
            module="analysis",
            type="select",
            columns_count=1,
            position=8,
            tab_template=tab_data,
            group_template=associated_values_group,
            select_options=[
                "Financiamento",
                "Crédito com garantia de imóvel",
                "Portabilidade",
            ],
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Agência bancária",
            module="analysis",
            type="select",
            columns_count=1,
            position=9,
            select_options=[],
            tab_template=tab_data,
            group_template=associated_values_group,
            editable=True,
            creator=creator,
        )

        credit_analysis_group = DynamicFieldGroupTemplate.objects.create(
            name="Análise de crédito",
            module="analysis",
            creator=creator,
            tab_template=tab_data,
            position=2,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor renda formal",
            module="analysis",
            type="currency",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor imóvel",
            module="analysis",
            type="currency",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor desconto",
            module="analysis",
            type="currency",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor financiamento",
            module="analysis",
            type="currency",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor subsídio",
            module="analysis",
            type="currency",
            columns_count=1,
            position=5,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor FGTS",
            module="analysis",
            type="currency",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor entrada",
            module="analysis",
            type="currency",
            columns_count=1,
            position=7,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor recurso próprio",
            module="analysis",
            type="currency",
            columns_count=2,
            position=8,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Total venda",
            module="analysis",
            type="currency",
            columns_count=1,
            position=9,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Total pagamento",
            module="analysis",
            type="currency",
            columns_count=1,
            position=12,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Total para análise de crédito",
            module="analysis",
            type="currency",
            columns_count=1,
            position=13,
            tab_template=tab_data,
            group_template=credit_analysis_group,
            creator=creator,
        )

        bank_approved_analysis_group = DynamicFieldGroupTemplate.objects.create(
            name="Análise aprovada pelo banco",
            module="analysis",
            creator=creator,
            tab_template=tab_data,
            position=3,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor renda formal (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor imóvel (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor desconto (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor financiamento (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor subsídio (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=5,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor FGTS (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor entrada (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=7,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor recurso próprio (aprovada)",
            module="analysis",
            type="currency",
            columns_count=2,
            position=8,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Total venda (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=9,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Total pagamento (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=10,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Total aprovação para análise de crédito (aprovada)",
            module="analysis",
            type="currency",
            columns_count=1,
            position=11,
            tab_template=tab_data,
            group_template=bank_approved_analysis_group,
            creator=creator,
        )

    def create_documents_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Documentos",
            module="analysis",
            creator=creator,
            position=4,
        )

        prof_of_income_group = DynamicFieldGroupTemplate.objects.create(
            name="Comprovação de renda",
            module="analysis",
            creator=creator,
            tab_template=tab_data,
            position=2,
        )
        DynamicFieldTemplate.objects.create(
            name="Declaração IRRF",
            description="Declaração de IRRF completa e cópia "
            "do protocolo de entrega na SRF",
            module="analysis",
            type="document",
            columns_count=3,
            position=1,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Extrato bancário - PF",
            description="Extrato bancário dos últimos 6 meses - Pessoa Fisica",
            module="analysis",
            type="document",
            columns_count=3,
            position=2,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Extrato bancário - PJ",
            description="Extrato bancário dos últimos 3 meses - Pessoa Jurídica",
            module="analysis",
            type="document",
            columns_count=3,
            position=3,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Extrato/holerite rec.aposentado",
            description="Extrato e/ou holerite de recebimento de aposentadoria",
            module="analysis",
            type="document",
            columns_count=3,
            position=4,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Holerite atualizado",
            description="3 últimos holerite - meses",
            module="analysis",
            type="document",
            columns_count=3,
            position=5,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )

        use_of_fgts_group = DynamicFieldGroupTemplate.objects.create(
            name="Utilização de fgts",
            module="analysis",
            creator=creator,
            tab_template=tab_data,
            position=3,
        )
        DynamicFieldTemplate.objects.create(
            name="Cadastro pis",
            description="Comprovante de cadastro / numero de inscrição no PIS",
            module="analysis",
            type="document",
            columns_count=3,
            position=1,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Carteira profissional",
            description="Cópia da CTPS completa",
            module="analysis",
            type="document",
            columns_count=3,
            position=2,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Comprovante de endereço - FGTS",
            description="Comprovante de residência do endereço atual "
            "e do endereço anterior (atual e do ano passado)",
            module="analysis",
            type="document",
            columns_count=3,
            position=3,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Declaração do empregador",
            description="Declaração do Empregador - sobre opção do FGTS",
            module="analysis",
            type="document",
            columns_count=3,
            position=4,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Extrato analítico FGTS",
            description="Extrato analítico do FGTS fornecido pela CEF",
            module="analysis",
            type="document",
            columns_count=3,
            position=5,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        register_group = DynamicFieldGroupTemplate.objects.create(
            name="Registro",
            module="analysis",
            creator=creator,
            tab_template=tab_data,
            position=4,
        )
        DynamicFieldTemplate.objects.create(
            name="Protocolo - cartório",
            description="Anexar protocolo de entrada do "
            "registro do contrato no Cartório",
            module="analysis",
            type="document",
            columns_count=3,
            position=1,
            tab_template=tab_data,
            group_template=register_group,
            editable=True,
            creator=creator,
        )

    create_fixed_tabs()
    create_building_data_tab()
    create_credit_analyse_tab()
    create_documents_tab()


def populate_contract_template():
    user_model = get_user_model()
    creator = user_model.objects.filter(is_staff=True).first()

    def create_fixed_tabs():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Dados",
            is_fixed=True,
            is_mandatory=True,
            module="contracts",
            creator=creator,
            position=1,
        )
        DynamicFieldTemplate.objects.create(
            name="UF",
            module="contracts",
            type="text",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            editable=False,
            is_fixed=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Cidade",
            module="contracts",
            type="text",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            editable=False,
            is_fixed=True,
            creator=creator,
        )
        DynamicFieldTabTemplate.objects.create(
            name="Evolução",
            is_fixed=True,
            is_mandatory=True,
            module="contracts",
            creator=creator,
            position=5,
        )

        DynamicFieldTabTemplate.objects.create(
            name="Prestação de contas",
            is_fixed=True,
            is_mandatory=True,
            cannot_have_dynamic_fields=True,
            module="contracts",
            creator=creator,
            position=6,
        )
        DynamicFieldTabTemplate.objects.create(
            name="Anexos",
            is_fixed=True,
            is_mandatory=True,
            module="contracts",
            creator=creator,
            position=7,
        )

    def create_building_data_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Dados do imóvel",
            module="contracts",
            creator=creator,
            position=2,
        )

        building_data_group = DynamicFieldGroupTemplate.objects.create(
            name="Dados do imóvel",
            module="contracts",
            creator=creator,
            tab_template=tab_data,
            position=1,
        )
        DynamicFieldTemplate.objects.create(
            name="Matrícula do RGI",
            module="contracts",
            type="text",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Tipo imóvel",
            module="contracts",
            type="select",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            select_options=[
                "Casa",
                "Apartamento",
                "Terreno",
                "Comercial",
                "Rural",
            ],
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Nome do edifício",
            module="contracts",
            type="text",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="CEP",
            module="contracts",
            type="text",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Logradouro",
            module="contracts",
            type="text",
            columns_count=2,
            position=5,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Bairro",
            module="contracts",
            type="text",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="UF do imóvel",
            module="contracts",
            type="text",
            is_list_display=True,
            columns_count=1,
            position=7,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=False,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Cidade do imóvel",
            module="contracts",
            type="text",
            is_list_display=True,
            columns_count=1,
            position=8,
            tab_template=tab_data,
            group_template=building_data_group,
            editable=False,
            creator=creator,
        )

        has_complement_group = DynamicFieldGroupTemplate.objects.create(
            name="Possui complemento?",
            is_mandatory=False,
            module="contracts",
            creator=creator,
            tab_template=tab_data,
            position=2,
        )
        DynamicFieldTemplate.objects.create(
            name="Empreendimento",
            module="contracts",
            type="text",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=has_complement_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Bloco",
            module="contracts",
            type="text",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=has_complement_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Unidade",
            module="contracts",
            type="text",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=has_complement_group,
            editable=True,
            creator=creator,
        )

    def create_contract_values_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Valores do contrato",
            module="contracts",
            creator=creator,
            position=3,
        )
        dates_group = DynamicFieldGroupTemplate.objects.create(
            name="Datas",
            module="contracts",
            creator=creator,
            tab_template=tab_data,
            position=1,
        )
        DynamicFieldTemplate.objects.create(
            name="Data da venda",
            module="contracts",
            type="date",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=dates_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data emisssão do contrato",
            module="contracts",
            type="date",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=dates_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Previsão assinatura",
            module="contracts",
            type="date",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=dates_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data assinatura cliente",
            module="contracts",
            type="date",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=dates_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data congelamento",
            module="contracts",
            type="date",
            columns_count=1,
            position=5,
            tab_template=tab_data,
            group_template=dates_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data envio banco",
            module="contracts",
            type="date",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            group_template=dates_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Data pagamento VMD",
            module="contracts",
            type="date",
            columns_count=1,
            position=7,
            tab_template=tab_data,
            group_template=dates_group,
            editable=True,
            creator=creator,
        )

        associated_values_group = DynamicFieldGroupTemplate.objects.create(
            name="Valores associados",
            module="contracts",
            creator=creator,
            tab_template=tab_data,
            position=2,
        )
        DynamicFieldTemplate.objects.create(
            name="Tipo de renda",
            module="contracts",
            type="select",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=associated_values_group,
            select_options=[
                "Formal",
                "Informal",
                "Mista",
            ],
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Utilização FGTS?",
            module="contracts",
            type="boolean",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=associated_values_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Comprovada 36 meses de FGTS?",
            module="contracts",
            type="boolean",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=associated_values_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Modalidade",
            module="contracts",
            type="select",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=associated_values_group,
            select_options=[
                "Consórcio",
                "Minha casa minha vida",
                "Price",
                "Pró Cotista",
                "SAC",
                "SBPE",
                "SFH",
                "SFI",
            ],
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Tipo de crédito",
            module="contracts",
            type="select",
            columns_count=1,
            position=5,
            tab_template=tab_data,
            group_template=associated_values_group,
            select_options=[
                "Financiamento",
                "Crédito com garantia de imóvel",
                "Portabilidade",
            ],
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Agência bancária",
            module="contracts",
            type="select",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            select_options=[],
            group_template=associated_values_group,
            editable=True,
            creator=creator,
        )

        contract_group = DynamicFieldGroupTemplate.objects.create(
            name="Contrato",
            module="contracts",
            creator=creator,
            tab_template=tab_data,
            position=4,
        )
        DynamicFieldTemplate.objects.create(
            name="Tipo do contrato",
            module="contracts",
            type="select",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=contract_group,
            select_options=["Venda"],
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor original contrato",
            module="contracts",
            type="currency",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )

        DynamicFieldTemplate.objects.create(
            name="Valor atualizado contrato",
            module="contracts",
            type="currency",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Saldo devedor",
            module="contracts",
            type="currency",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Total pago contratual",
            module="contracts",
            type="currency",
            columns_count=1,
            position=5,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Total pago não contratual",
            module="contracts",
            type="currency",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Total pago contrato",
            module="contracts",
            type="currency",
            columns_count=1,
            position=7,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Percentual pro soluto",
            module="contracts",
            type="integer",
            columns_count=1,
            position=8,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor juros",
            module="contracts",
            type="currency",
            columns_count=1,
            position=9,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor multa",
            module="contracts",
            type="currency",
            columns_count=1,
            position=10,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor avaliação",
            module="contracts",
            type="currency",
            columns_count=1,
            position=11,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor terreno",
            module="contracts",
            type="currency",
            columns_count=1,
            position=12,
            tab_template=tab_data,
            group_template=contract_group,
            creator=creator,
        )

        funding_group = DynamicFieldGroupTemplate.objects.create(
            name="Financiamento",
            module="contracts",
            creator=creator,
            tab_template=tab_data,
            position=4,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor subsídio",
            module="contracts",
            type="currency",
            columns_count=1,
            position=1,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor FGTS",
            module="contracts",
            type="currency",
            columns_count=1,
            position=2,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Financiamento",
            module="contracts",
            type="currency",
            columns_count=1,
            position=3,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor subsídio negociado",
            module="contracts",
            type="currency",
            columns_count=1,
            position=4,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor FGTS negociado",
            module="contracts",
            type="currency",
            columns_count=1,
            position=5,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Financiamento negociado",
            module="contracts",
            type="currency",
            columns_count=1,
            position=6,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor recurso próprio negociado",
            module="contracts",
            type="currency",
            columns_count=1,
            position=7,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor total negociado",
            module="contracts",
            type="currency",
            columns_count=2,
            position=8,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor renda formal",
            module="contracts",
            type="currency",
            columns_count=1,
            position=9,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Financiamento creditado pelo banco",
            module="contracts",
            type="currency",
            columns_count=1,
            position=10,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Número contrato Ag. financiamento",
            module="contracts",
            type="text",
            columns_count=1,
            position=11,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )

        DynamicFieldTemplate.objects.create(
            name="Taxa banco",
            module="contracts",
            type="currency",
            columns_count=1,
            position=12,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Taxa VMD",
            module="contracts",
            type="currency",
            columns_count=1,
            position=13,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor outras taxas",
            module="contracts",
            type="currency",
            columns_count=1,
            position=14,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor CRI",
            module="contracts",
            type="currency",
            columns_count=1,
            position=15,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Valor ITBI",
            module="contracts",
            type="currency",
            columns_count=1,
            position=16,
            tab_template=tab_data,
            group_template=funding_group,
            creator=creator,
        )

    def create_documents_tab():
        tab_data = DynamicFieldTabTemplate.objects.create(
            name="Documentos",
            module="contracts",
            creator=creator,
            position=4,
        )

        prof_of_income_group = DynamicFieldGroupTemplate.objects.create(
            name="Comprovação de renda",
            module="contracts",
            creator=creator,
            tab_template=tab_data,
            position=2,
        )
        DynamicFieldTemplate.objects.create(
            name="Declaração IRRF",
            description="Declaração de IRRF completa e cópia "
            "do protocolo de entrega na SRF",
            module="contracts",
            type="document",
            columns_count=3,
            position=1,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Extrato bancário - PF",
            description="Extrato bancário dos últimos 6 meses - Pessoa Fisica",
            module="contracts",
            type="document",
            columns_count=3,
            position=2,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Extrato bancário - PJ",
            description="Extrato bancário dos últimos 3 meses - Pessoa Jurídica",
            module="contracts",
            type="document",
            columns_count=3,
            position=3,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Extrato/holerite rec.aposentado",
            description="Extrato e/ou holerite de recebimento de aposentadoria",
            module="contracts",
            type="document",
            columns_count=3,
            position=4,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Holerite atualizado",
            description="3 últimos holerite - meses",
            module="contracts",
            type="document",
            columns_count=3,
            position=5,
            tab_template=tab_data,
            group_template=prof_of_income_group,
            editable=True,
            creator=creator,
        )

        use_of_fgts_group = DynamicFieldGroupTemplate.objects.create(
            name="Utilização de fgts",
            module="contracts",
            creator=creator,
            tab_template=tab_data,
            position=3,
        )
        DynamicFieldTemplate.objects.create(
            name="Cadastro pis",
            description="Comprovante de cadastro / numero de inscrição no PIS",
            module="contracts",
            type="document",
            columns_count=3,
            position=1,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Carteira profissional",
            description="Cópia da CTPS completa",
            module="contracts",
            type="document",
            columns_count=3,
            position=2,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Comprovante de endereço - FGTS",
            description="Comprovante de residência do endereço atual "
            "e do endereço anterior (atual e do ano passado)",
            module="contracts",
            type="document",
            columns_count=3,
            position=3,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Declaração do empregador",
            description="Declaração do Empregador - sobre opção do FGTS",
            module="contracts",
            type="document",
            columns_count=3,
            position=4,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        DynamicFieldTemplate.objects.create(
            name="Extrato analítico FGTS",
            description="Extrato analítico do FGTS fornecido pela CEF",
            module="contracts",
            type="document",
            columns_count=3,
            position=5,
            tab_template=tab_data,
            group_template=use_of_fgts_group,
            editable=True,
            creator=creator,
        )
        register_group = DynamicFieldGroupTemplate.objects.create(
            name="Registro",
            module="contracts",
            creator=creator,
            tab_template=tab_data,
            position=4,
        )
        DynamicFieldTemplate.objects.create(
            name="Protocolo - cartório",
            description="Anexar protocolo de entrada do registro "
            "do contrato no Cartório",
            module="contracts",
            type="document",
            columns_count=3,
            position=1,
            tab_template=tab_data,
            group_template=register_group,
            editable=True,
            creator=creator,
        )

    create_fixed_tabs()
    create_building_data_tab()
    create_contract_values_tab()
    create_documents_tab()
