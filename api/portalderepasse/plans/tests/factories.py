import factory
from factory import Faker
from factory.django import DjangoModelFactory

from portalderepasse.plans.models import Plan
from portalderepasse.plans.models import PlanPricing
from portalderepasse.plans.models import Subscription
from portalderepasse.plans.models import SubscriptionLog
from portalderepasse.plans.text_choices import BillingInterval


class PlanFactory(DjangoModelFactory[Plan]):
    code = Faker("license_plate")
    name = Faker("name")

    class Meta:
        model = Plan


class PlanPricingFactory(DjangoModelFactory[PlanPricing]):
    plan = factory.SubFactory(PlanFactory)
    total_amount_micros = Faker("random_int")
    billing_interval = Faker(
        "random_element",
        elements=[BillingInterval.MONTHLY, BillingInterval.ANNUALLY],
    )

    class Meta:
        model = PlanPricing


class SubscriptionFactory(DjangoModelFactory[Subscription]):
    company = factory.SubFactory(
        "portalderepasse.companies.tests.factories.CompanyFactory",
    )
    plan_pricing = factory.SubFactory(PlanPricingFactory)

    is_customer_portal_available = True
    is_analyze_module_available = True
    is_contract_module_available = True

    is_user_quota_limited = True
    user_quota_count = 1000
    is_contract_quota_limited = True
    contract_quota_count = 1000
    is_storage_usage_quota_limited = True
    storage_usage_quota_megabytes = 1000
    is_email_sending_quota_limited = True
    email_sending_quota_count = 1000
    is_whatsapp_sending_quota_limited = True
    whatsapp_sending_quota_count = 1000

    total_amount_micros = Faker("random_int")
    total_discount_micros = 0
    creator = factory.SubFactory("portalderepasse.users.tests.factories.UserFactory")

    class Meta:
        model = Subscription


class SubscriptionLogFactory(DjangoModelFactory[SubscriptionLog]):
    subscription = factory.SubFactory(SubscriptionFactory)
    company = factory.SubFactory(
        "portalderepasse.companies.tests.factories.CompanyFactory",
    )
    user = factory.SubFactory("portalderepasse.users.tests.factories.UserFactory")
    action_flag = Faker(
        "random_element",
        elements=[action.value for action in SubscriptionLog.Action],
    )

    class Meta:
        model = SubscriptionLog
