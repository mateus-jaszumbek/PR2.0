import json

import pytest
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIRequestFactory
from rest_framework.test import force_authenticate

from portalderepasse.companies.api.views import CompanyInviteViewSet
from portalderepasse.companies.models import Company
from portalderepasse.companies.models import CompanyInvite
from portalderepasse.companies.models import Membership
from portalderepasse.plans.tests.factories import SubscriptionFactory
from portalderepasse.users.models import Permission

User = get_user_model()


pytestmark = pytest.mark.django_db


class TestCompanyInviteViewSet:
    def test_create_company_invite_add_view_permission(
        self,
        user: User,
        company: Company,
        membership_admin: Membership,
        rf: APIRequestFactory,
    ):
        membership_admin.company = company
        membership_admin.save()
        user.membership = membership_admin
        user.save()

        SubscriptionFactory(
            company=company,
        )

        delete_permission = Permission.objects.get(
            content_type__app_label="users",
            codename="delete_group",
        )
        delete_permission.is_staff_permission = False
        delete_permission.save()

        view_permission = Permission.objects.get(
            content_type__app_label="users",
            codename="view_group",
        )
        view_permission.is_staff_permission = False
        view_permission.save()

        data = {
            "name": "user exemple",
            "email": "user@example.com",
            "phone": None,
            "is_admin": True,
            "own_data_only": False,
            "groups": [],
            "user_permissions": [delete_permission.id],
            "cpf": "68734896031",
        }

        payload = json.dumps(data)
        request = rf.post(
            "/api/company_invites/",
            payload,
            content_type="application/json",
        )
        force_authenticate(request, user)

        view = CompanyInviteViewSet.as_view({"post": "create"})
        response = view(request)

        invite = CompanyInvite.objects.get(
            id=response.data["id"],
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert invite.user_permissions.count() == 2
        assert view_permission in invite.user_permissions.all()
