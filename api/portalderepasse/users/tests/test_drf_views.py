import json
from collections.abc import Callable
from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.core import mail
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIRequestFactory
from rest_framework.test import force_authenticate

from portalderepasse.companies.models import Company
from portalderepasse.companies.models import Membership
from portalderepasse.plans.models import Plan
from portalderepasse.users.api.views import CustomUserViewSet
from portalderepasse.users.api.views import GroupViewSet
from portalderepasse.users.api.views import RegistrationInviteViewSet
from portalderepasse.users.models import Group
from portalderepasse.users.models import Permission
from portalderepasse.users.models import RegistrationInvite

pytestmark = pytest.mark.django_db


User = get_user_model()


class TestCustomUserViewSet:
    def test_create_user(
        self,
        registration_invite: RegistrationInvite,
        rf: APIRequestFactory,
    ):
        data = {
            "name": registration_invite.name,
            "phone": "+5547999999999",
            "cpf": "89297702074",
            "email": registration_invite.email,
            "password": "R$kcuL57V!",
            "re_password": "R$kcuL57V!",
            "company_cnpj": "96861494000178",
            "company_full_name": "Company 01",
            "company_display_name": "01",
            "company_state_registration": "pr",
            "registration_invite": str(registration_invite.key),
        }
        payload = json.dumps(data)
        request = rf.post("/auth/users/", payload, content_type="application/json")

        view = CustomUserViewSet.as_view({"post": "create"})
        response = view(request)

        assert response.status_code == status.HTTP_201_CREATED
        assert len(mail.outbox) == 1
        assert "Confirm my email" in mail.outbox.pop().alternatives[0][0]

    def test_create_user_sending_email_key(
        self,
        registration_invite: RegistrationInvite,
        rf: APIRequestFactory,
    ):
        data = {
            "name": registration_invite.name,
            "cpf": "42061045065",
            "email": registration_invite.email,
            "password": "R$kcuL57V!",
            "re_password": "R$kcuL57V!",
            "company_cnpj": "96861494000178",
            "company_full_name": "Company 01",
            "company_display_name": "01",
            "company_state_registration": "pr",
            "registration_invite": str(registration_invite.key),
        }
        payload = json.dumps(data)
        request = rf.post(
            "/auth/users/",
            payload,
            content_type="application/json",
            query_params={"email_key": registration_invite.email_key},
        )

        view = CustomUserViewSet.as_view({"post": "create"})
        response = view(request)

        assert response.status_code == status.HTTP_201_CREATED
        assert len(mail.outbox) == 0

    def test_update_user_add_view_permission(
        self,
        make_user_object: Callable,
        company: Company,
        make_membership_object: Callable,
        rf: APIRequestFactory,
    ):
        user = make_user_object()
        user_company_admin = make_user_object()
        membership = make_membership_object(user=user, company=company)
        membership_admin = make_membership_object(
            user=user_company_admin,
            company=company,
            is_admin=True,
        )

        user.membership = membership
        user.save()
        user_company_admin.membership = membership_admin
        user_company_admin.save()

        delete_permission = Permission.objects.get(codename="delete_user")
        delete_permission.is_staff_permission = False
        delete_permission.save()

        view_permission = Permission.objects.get(codename="view_user")
        view_permission.is_staff_permission = False
        view_permission.save()

        data = {
            "user_permissions": [delete_permission.id],
        }
        payload = json.dumps(data)
        request = rf.patch(
            f"/auth/users/{user.id}/",
            payload,
            content_type="application/json",
        )
        force_authenticate(request, user_company_admin)

        view = CustomUserViewSet.as_view({"patch": "partial_update"})
        response = view(request, id=user.id)

        assert response.status_code == status.HTTP_200_OK
        assert user.user_permissions.count() == 2
        assert view_permission in user.user_permissions.all()


class TestGroupViewSet:
    def test_create_group_add_view_permission(
        self,
        company: Company,
        membership_admin: Membership,
        user: User,
        rf: APIRequestFactory,
    ):
        membership_admin.company = company
        membership_admin.save()
        user.membership = membership_admin
        user.save()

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
            "name": "some name to this permission group",
            "permissions": [delete_permission.id],
        }
        payload = json.dumps(data)
        request = rf.post(
            "/auth/groups/",
            payload,
            content_type="application/json",
        )
        force_authenticate(request, user)

        view = GroupViewSet.as_view({"post": "create"})
        response = view(request)

        group = Group.objects.get(id=response.data["id"])
        assert response.status_code == status.HTTP_201_CREATED
        assert group.permissions.count() == 2
        assert view_permission in group.permissions.all()

    def test_update_group_add_view_permission(
        self,
        group: Group,
        company: Company,
        membership_admin: Membership,
        user: User,
        rf: APIRequestFactory,
    ):
        group.company = company
        group.save()
        membership_admin.company = company
        membership_admin.save()
        user.membership = membership_admin
        user.save()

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
            "permissions": [delete_permission.id],
        }
        payload = json.dumps(data)
        request = rf.patch(
            f"/auth/groups/{group.id}/",
            payload,
            content_type="application/json",
        )
        force_authenticate(request, user)

        view = GroupViewSet.as_view({"patch": "partial_update"})
        response = view(request, pk=group.id)

        assert response.status_code == status.HTTP_200_OK
        assert group.permissions.count() == 2
        assert view_permission in group.permissions.all()


class TestRegistrationInviteViewSet:
    def test_create(
        self,
        user_seller: User,
        plan: Plan,
        rf: APIRequestFactory,
    ):
        data = {
            "name": "user",
            "email": "user@example.com",
            "phone": "+5547999999999",
            "plan": plan.id,
            "billing_interval": "monthly",
            "valid_until": str(timezone.now() + timedelta(days=120)),
            "total_amount_micros": 120_000_000,
            "total_discount_micros": 20_000_000,
            "unit_installment_micros": 120_000_000,
            "installments_count": 1,
            "expires_at": str(timezone.now() + timedelta(days=7)),
        }

        payload = json.dumps(data)
        request = rf.post(
            "/auth/registration_invites/",
            payload,
            content_type="application/json",
        )
        force_authenticate(request, user_seller)

        view = RegistrationInviteViewSet.as_view({"post": "create"})
        response = view(request)

        assert response.status_code == status.HTTP_201_CREATED
        assert RegistrationInvite.objects.count() == 1

    @pytest.mark.skip(reason="Not implemented")
    def test_complete(self):
        pass

    @pytest.mark.skip(reason="Not implemented")
    def test_notify_by_email(self):
        pass
