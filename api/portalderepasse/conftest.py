from collections.abc import Callable

import pytest

from portalderepasse.companies.models import Company
from portalderepasse.companies.models import Membership
from portalderepasse.companies.tests.factories import CompanyFactory
from portalderepasse.companies.tests.factories import MembershipFactory
from portalderepasse.plans.models import Plan
from portalderepasse.plans.models import Subscription
from portalderepasse.plans.models import SubscriptionLog
from portalderepasse.plans.tests.factories import PlanFactory
from portalderepasse.plans.tests.factories import PlanPricingFactory
from portalderepasse.plans.tests.factories import SubscriptionFactory
from portalderepasse.plans.tests.factories import SubscriptionLogFactory
from portalderepasse.plans.text_choices import BillingInterval
from portalderepasse.users.models import Group
from portalderepasse.users.models import RegistrationInvite
from portalderepasse.users.models import User
from portalderepasse.users.tests.factories import GroupFactory
from portalderepasse.users.tests.factories import RegistrationInviteFactory
from portalderepasse.users.tests.factories import UserFactory


@pytest.fixture(autouse=True)
def _media_storage(settings, tmpdir) -> None:
    settings.MEDIA_ROOT = tmpdir.strpath


@pytest.fixture
def user() -> User:
    return UserFactory()


@pytest.fixture
def user_seller() -> User:
    return UserFactory(is_seller=True)


@pytest.fixture
def make_user_object() -> Callable:
    def _make_user_object(**kwargs) -> User:
        return UserFactory(**kwargs)

    return _make_user_object


@pytest.fixture
def registration_invite(plan: Plan) -> RegistrationInvite:
    return RegistrationInviteFactory(
        plan=plan,
        billing_interval=plan.pricings.first().billing_interval,
        total_amount_micros=120_000_000,
        total_discount_micros=0,
        unit_installment_micros=120_000_000,
        installments_count=1,
    )


@pytest.fixture
def company() -> Company:
    return CompanyFactory()


@pytest.fixture
def make_company_object() -> Callable:
    def _make_company_object(**kwargs) -> Company:
        return CompanyFactory(**kwargs)

    return _make_company_object


@pytest.fixture
def membership() -> Membership:
    return MembershipFactory()


@pytest.fixture
def make_membership_object() -> Callable:
    def _make_membership_object(**kwargs) -> Membership:
        return MembershipFactory(**kwargs)

    return _make_membership_object


@pytest.fixture
def membership_admin() -> Membership:
    return MembershipFactory(is_admin=True)


@pytest.fixture
def group() -> Group:
    return GroupFactory()


@pytest.fixture
def plan() -> Plan:
    plan = PlanFactory()

    for interval in BillingInterval:
        PlanPricingFactory(plan=plan, billing_interval=interval)

    return plan


@pytest.fixture
def subscription() -> Subscription:
    return SubscriptionFactory()


@pytest.fixture
def make_subscription_object() -> Callable:
    def _make_subscription_object(**kwargs) -> Subscription:
        return SubscriptionFactory(**kwargs)

    return _make_subscription_object


@pytest.fixture
def make_subscription_log_object() -> Callable:
    def _make_subscription_log_object(**kwargs) -> SubscriptionLog:
        return SubscriptionLogFactory(**kwargs)

    return _make_subscription_log_object
