from rest_framework.routers import DefaultRouter

from portalderepasse.analysis.api.logs_views import AnalysisLogViewSet
from portalderepasse.analysis.api.views import AnalysisApplicationViewSet
from portalderepasse.analysis.api.views import AnalysisAttachmentViewSet
from portalderepasse.analysis.api.views import AnalysisPartnershipViewSet
from portalderepasse.analysis.api.views import AnalysisResponsibilityViewSet
from portalderepasse.analysis.api.views import AnalysisViewSet
from portalderepasse.communications.api.views import CommunicationViewSet
from portalderepasse.companies.api.views import CompanyInviteViewSet
from portalderepasse.companies.api.views import CompanyPartnerViewSet
from portalderepasse.companies.api.views import CompanyViewSet
from portalderepasse.contracts.api.accountabilities_views import (
    ContractAccountabilityViewSet,
)
from portalderepasse.contracts.api.logs_views import ContractLogViewSet
from portalderepasse.contracts.api.views import ContractApplicationViewSet
from portalderepasse.contracts.api.views import ContractAttachmentViewSet
from portalderepasse.contracts.api.views import ContractPartnershipViewSet
from portalderepasse.contracts.api.views import ContractResponsibilityViewSet
from portalderepasse.contracts.api.views import ContractViewSet
from portalderepasse.customers.api.views import CustomerViewSet
from portalderepasse.documents.api.views import DocumentViewSet
from portalderepasse.dynamic_fields.api.views import DynamicFieldGroupViewSet
from portalderepasse.dynamic_fields.api.views import DynamicFieldTabViewSet
from portalderepasse.dynamic_fields.api.views import DynamicFieldViewSet
from portalderepasse.geo.api.views import CityViewSet
from portalderepasse.geo.api.views import LocationViewSet
from portalderepasse.geo.api.views import StateViewSet
from portalderepasse.plans.api.views import PlanViewSet
from portalderepasse.plans.api.views import SubscriptionLogViewSet
from portalderepasse.plans.api.views import SubscriptionViewSet
from portalderepasse.users.api.views import RegistrationInviteViewSet
from portalderepasse.workflow.api.views import WorkflowGroupViewSet
from portalderepasse.workflow.api.views import WorkflowStageViewSet

router = DefaultRouter()


router.register("companies", CompanyViewSet)
router.register("registration_invites", RegistrationInviteViewSet)
router.register("company_invites", CompanyInviteViewSet)
router.register("company_partners", CompanyPartnerViewSet)
router.register("customers", CustomerViewSet)
router.register("analysis", AnalysisViewSet)
router.register("analysis_attachments", AnalysisAttachmentViewSet)
router.register("analysis_responsibilities", AnalysisResponsibilityViewSet)
router.register("analysis_partnerships", AnalysisPartnershipViewSet)
router.register("analysis_applications", AnalysisApplicationViewSet)
router.register("analysis_logs", AnalysisLogViewSet)
router.register("contracts", ContractViewSet)
router.register("contracts_attachments", ContractAttachmentViewSet)
router.register("contracts_responsibilities", ContractResponsibilityViewSet)
router.register("contracts_partnerships", ContractPartnershipViewSet)
router.register("contracts_accountabilities", ContractAccountabilityViewSet)
router.register("contracts_applications", ContractApplicationViewSet)
router.register("contract_logs", ContractLogViewSet)
router.register("dynamic_fields", DynamicFieldViewSet)
router.register("documents", DocumentViewSet)
router.register("states", StateViewSet)
router.register("cities", CityViewSet)
router.register("locations", LocationViewSet)
router.register("workflow_groups", WorkflowGroupViewSet)
router.register("workflow_stages", WorkflowStageViewSet)
router.register("communications", CommunicationViewSet)

router.register("plans", PlanViewSet)
router.register("plan_subscriptions", SubscriptionViewSet)
router.register("plan_subscription_logs", SubscriptionLogViewSet)

router.register(
    "dynamic_field_tabs",
    DynamicFieldTabViewSet,
    basename="dynamic-field-tab",
)
router.register(
    "dynamic_field_groups",
    DynamicFieldGroupViewSet,
    basename="dynamic-field-group",
)
router.register("dynamic_fields", DynamicFieldViewSet, basename="dynamic-field")


app_name = "api"
urlpatterns = router.urls
