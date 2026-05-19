from collections.abc import Callable
from datetime import datetime
from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIRequestFactory
from rest_framework.test import force_authenticate

from portalderepasse.companies.models import Company
from portalderepasse.companies.models import Membership
from portalderepasse.plans.api.views import SubscriptionLogViewSet
from portalderepasse.plans.api.views import SubscriptionViewSet
from portalderepasse.plans.models import Plan
from portalderepasse.plans.models import Subscription
from portalderepasse.plans.models import SubscriptionLog
from portalderepasse.plans.tests.factories import SubscriptionFactory

User = get_user_model()


pytestmark = pytest.mark.django_db


class TestSubscriptionViewSet:
    def test_list(
        self,
        user: User,
        make_company_object: Callable,
        membership_admin: Membership,
        make_subscription_object: Callable,
        rf: APIRequestFactory,
    ):
        companies = [make_company_object() for _ in range(3)]
        for company in companies:
            for _ in range(3):
                make_subscription_object(company=company)

        company_in_analyse = companies[0]

        membership_admin.user = user
        membership_admin.company = company_in_analyse
        membership_admin.save()

        request = rf.get("/api/plan_subscriptions/")
        view = SubscriptionViewSet.as_view({"get": "list"})

        force_authenticate(request, user)

        response = view(request)
        assert response.status_code == 200
        assert len(response.data) == company_in_analyse.subscriptions.count()

        company_subscriptions_id = company_in_analyse.subscriptions.values_list(
            "id",
            flat=True,
        )
        assert (
            len(
                [
                    subscription["id"]
                    for subscription in response.data
                    if subscription["id"] in company_subscriptions_id
                ],
            )
            == company_in_analyse.subscriptions.count()
        )

    def test_list_filter_by_active(
        self,
        user: User,
        make_company_object: Callable,
        membership_admin: Membership,
        make_subscription_object: Callable,
        rf: APIRequestFactory,
    ):
        companies = [make_company_object() for _ in range(3)]
        for company in companies:
            for n in range(3):
                if n == 2:
                    make_subscription_object(company=company)
                else:
                    make_subscription_object(
                        company=company,
                        valid_until=timezone.now() - timedelta(days=1),
                    )

        company_in_analyse = companies[0]

        membership_admin.user = user
        membership_admin.company = company_in_analyse
        membership_admin.save()

        request = rf.get("/api/plan_subscriptions/?is_active=true")
        view = SubscriptionViewSet.as_view({"get": "list"})

        force_authenticate(request, user)

        response = view(request)
        assert response.status_code == 200
        assert len(response.data) == 1
        assert response.data[0]["is_active"]

    def test_create(
        self,
        user_seller: User,
        company: Company,
        plan: Plan,
        rf: APIRequestFactory,
    ):
        SubscriptionFactory(company=company)

        data = {
            "company": company.id,
            "plan_pricing": plan.pricings.first().id,
            "total_discount_micros": 0,
            "unit_installment_micros": 120_000_000,
            "installments_count": 1,
            "valid_until": str(timezone.now() + timedelta(days=30 * 12)),
        }

        request = rf.post(
            "/api/plan_subscriptions/",
            data=data,
            content_type="application/json",
        )
        force_authenticate(request, user_seller)

        view = SubscriptionViewSet.as_view({"post": "create"})
        response = view(request)

        assert response.status_code == 201
        assert (
            Subscription.objects.get(id=response.data["id"]).total_amount_micros
            == plan.pricings.first().total_amount_micros
        )

    def test_update(
        self,
        user_seller: User,
        company: Company,
        subscription: Subscription,
        rf: APIRequestFactory,
    ):
        subscription.company = company
        subscription.save()

        data = {
            "total_amount_micros": 120_000_000,
            "total_discount_micros": 0,
            "unit_installment_micros": 120_000_000,
            "installments_count": 1,
            "valid_until": str(timezone.now() + timedelta(days=30)),
        }

        request = rf.patch(
            f"/api/plan_subscriptions/{subscription.id}/",
            data=data,
            content_type="application/json",
        )
        force_authenticate(request, user_seller)

        view = SubscriptionViewSet.as_view({"patch": "partial_update"})
        response = view(request, id=subscription.id)

        assert response.status_code == 200


class TestSubscriptionLogViewSet:
    def test_list(
        self,
        user_seller: User,
        make_company_object: Callable,
        make_subscription_log_object: Callable,
        rf: APIRequestFactory,
    ):
        companies = [make_company_object() for _ in range(3)]
        for company in companies:
            for _ in range(3):
                make_subscription_log_object(company=company, user=user_seller)

        company_in_analyse = companies[0]
        request = rf.get(
            f"/api/plan_subscription_logs/?company={company_in_analyse.id}",
        )
        view = SubscriptionLogViewSet.as_view({"get": "list"})

        force_authenticate(request, user_seller)

        response = view(request)

        assert response.status_code == 200
        assert (
            len(response.data["results"])
            == SubscriptionLog.objects.filter(company=company_in_analyse).count()
        )
        assert datetime.fromisoformat(
            response.data["results"][0]["action_time"],
        ) > datetime.fromisoformat(response.data["results"][1]["action_time"])
