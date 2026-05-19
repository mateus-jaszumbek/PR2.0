import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIRequestFactory
from rest_framework.test import force_authenticate

from portalderepasse.companies.api.views import CompanyViewSet
from portalderepasse.companies.models import Company
from portalderepasse.companies.models import Membership

pytestmark = pytest.mark.django_db


User = get_user_model()


class TestCompanyViewSet:
    def test_company_admin_retrieve_company(
        self,
        company: Company,
        user: User,
        membership_admin: Membership,
        rf: APIRequestFactory,
    ):
        membership_admin.company = company
        membership_admin.user = user
        membership_admin.save()

        request = rf.get(f"/api/companies/{company.id}")
        force_authenticate(request, user)

        view = CompanyViewSet.as_view({"get": "retrieve"})
        response = view(request, pk=company.id)

        assert response.status_code == 200
