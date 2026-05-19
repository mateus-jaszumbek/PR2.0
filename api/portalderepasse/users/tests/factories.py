from collections.abc import Sequence
from typing import Any

import factory
from factory import Faker
from factory import post_generation
from factory.django import DjangoModelFactory

from portalderepasse.companies.tests.factories import CompanyFactory
from portalderepasse.plans.tests.factories import PlanFactory
from portalderepasse.users.models import Group
from portalderepasse.users.models import RegistrationInvite
from portalderepasse.users.models import User


class UserFactory(DjangoModelFactory[User]):
    email = Faker("email")
    name = Faker("name")
    cpf = Faker("cpf", locale="pt_BR")
    phone = Faker("phone_number")

    @post_generation
    def password(self, create: bool, extracted: Sequence[Any], **kwargs):  # noqa: FBT001
        password = (
            extracted
            if extracted
            else Faker(
                "password",
                length=42,
                special_chars=True,
                digits=True,
                upper_case=True,
                lower_case=True,
            ).evaluate(None, None, extra={"locale": None})
        )
        self.set_password(password)

    @classmethod
    def _after_postgeneration(cls, instance, create, results=None):
        """Save again the instance if creating and at least one hook ran."""
        if create and results and not cls._meta.skip_postgeneration_save:
            # Some post-generation hooks ran, and may have modified us.
            instance.save()

    class Meta:
        model = User
        django_get_or_create = ["email"]


class RegistrationInviteFactory(DjangoModelFactory[RegistrationInvite]):
    name = Faker("name")
    email = Faker("email")
    plan = factory.SubFactory(PlanFactory)
    creator = factory.SubFactory(UserFactory)

    class Meta:
        model = RegistrationInvite


class GroupFactory(DjangoModelFactory[Group]):
    name = Faker("name")
    company = factory.SubFactory(CompanyFactory)
    creator = factory.SubFactory(UserFactory)

    class Meta:
        model = Group
