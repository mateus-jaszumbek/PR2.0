import uuid
from collections.abc import Iterable

import pghistory
from django.conf import settings
from django.contrib import auth
from django.contrib.auth.base_user import AbstractBaseUser
from django.contrib.auth.models import PermissionManager
from django.contrib.contenttypes.models import ContentType
from django.core.exceptions import PermissionDenied
from django.core.mail import send_mail
from django.db import models
from django.urls import reverse
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from django_cpf_cnpj.fields import CPFField
from model_utils import FieldTracker
from phonenumber_field.modelfields import PhoneNumberField
from simple_history.models import HistoricalRecords

from portalderepasse.plans.text_choices import BillingInterval
from portalderepasse.users.managers import UserManager


class PermissionModule(models.Model):
    """
    Permission Module to better categorize permissions instead with default App Label
    """

    code = models.SlugField(max_length=255, unique=True)
    name = models.CharField(max_length=255, unique=True)

    class Meta:
        verbose_name = _("permission module")
        verbose_name_plural = _("permission modules")

    def __str__(self):
        return self.code


class Permission(models.Model):
    """
    Permission model based on django.contrib.models.Permission to keep compatibility
    with Django Admin permission system.
    """

    permission_module = models.ForeignKey(
        PermissionModule,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="permissions",
    )
    name = models.CharField(_("name"), max_length=255)
    content_type = models.ForeignKey(
        ContentType,
        models.CASCADE,
        verbose_name=_("content type"),
        related_name="permissions",
    )
    codename = models.CharField(_("codename"), max_length=255)
    is_staff_permission = models.BooleanField(default=True)

    objects = PermissionManager()

    class Meta:
        verbose_name = _("permission")
        verbose_name_plural = _("permissions")
        unique_together = [["content_type", "codename"]]
        ordering = ["content_type__app_label", "content_type__model", "codename"]

    def __str__(self):
        if self.permission_module:
            return f"{self.permission_module.code}.{self.codename}"
        return f"- .{self.codename}"

    def natural_key(self):
        return self.codename, *self.content_type.natural_key()

    natural_key.dependencies = ["contenttypes.contenttype"]


class GroupManager(models.Manager):
    use_in_migrations = True

    def get_by_natural_key(self, company_cnpj, company_cpf, group_name):
        """
        Both company cnpj and cpf are needed to make a unique identification
        """
        return self.get(
            company__cnpj=company_cnpj,
            company__cpf=company_cpf,
            name=group_name,
        )


@pghistory.track()
class Group(models.Model):
    """
    Group model based on django.contrib.models.Group to keep compatibility
    with Django Admin permission system.
    """

    name = models.CharField(_("name"), max_length=255)
    company = models.ForeignKey(
        "companies.Company",
        on_delete=models.CASCADE,
        related_name="permission_groups",
    )
    permissions = models.ManyToManyField(
        Permission,
        verbose_name=_("permissions"),
        blank=True,
    )
    creator = models.ForeignKey(
        "users.User",
        on_delete=models.PROTECT,
        related_name="created_groups",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    objects = GroupManager()

    class Meta:
        verbose_name = _("access profile")
        verbose_name_plural = _("access profiles")
        unique_together = [["company", "name"]]

    def __str__(self):
        return f"{self.company.full_name} - {self.name}"

    def natural_key(self):
        return (
            self.company.cnpj,
            self.company.cpf,
            self.name,
        )

    def users_count(self):
        return self.users.count()


@pghistory.track()
class User(AbstractBaseUser):
    """
    Implement a fully featured User model with admin-compliant permissions
    and add the fields and methods necessary to support the Group and Permission
    models using the ModelBackend.
    """

    name = models.CharField(_("Name of User"), max_length=255)
    email = models.EmailField(_("email address"), unique=True)
    email_otp_code = models.CharField(max_length=10, null=True, blank=True)
    email_otp_code_sent_at = models.DateTimeField(null=True, blank=True)
    phone = PhoneNumberField(
        verbose_name=_("phone"),
        null=True,
        blank=True,
        unique=True,
    )
    cpf = CPFField(masked=True, null=True, unique=True)
    avatar = models.ImageField(null=True, blank=True, upload_to="user_avatar")
    is_seller = models.BooleanField(
        default=False,
        help_text=_("Designates whether this user is a seller."),
    )
    verified_email = models.BooleanField(default=False)
    verified_email_at = models.DateTimeField(null=True, blank=True)
    verified_phone = models.BooleanField(default=False)
    verified_phone_at = models.DateTimeField(null=True, blank=True)
    deleted_at = models.DateTimeField(null=True, blank=True)
    deleted_by = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="deleted_users",
    )
    is_staff = models.BooleanField(
        _("staff status"),
        default=False,
        help_text=_("Designates whether the user can log into this admin site."),
    )
    is_superuser = models.BooleanField(
        _("superuser status"),
        default=False,
        help_text=_(
            "Designates that this user has all permissions without "
            "explicitly assigning them.",
        ),
    )
    is_active = models.BooleanField(
        _("active"),
        default=True,
        help_text=_(
            "Designates whether this user should be treated as active. "
            "Unselect this instead of deleting accounts.",
        ),
    )
    date_joined = models.DateTimeField(_("date joined"), default=timezone.now)
    language_preference = models.CharField(
        max_length=16,
        default="pt-br",
        choices=settings.LANGUAGES,
        help_text=_(
            "Defines which language user prefer to interact with. "
            "This field store language in language code format (e.g., pt-br)",
        ),
    )
    groups = models.ManyToManyField(
        Group,
        verbose_name=_("groups"),
        blank=True,
        help_text=_(
            "The access profiles this user belongs to. A user will get all permissions "
            "granted to each of their access profiles.",
        ),
        related_name="users",
    )
    user_permissions = models.ManyToManyField(
        Permission,
        verbose_name=_("user permissions"),
        blank=True,
        help_text=_("Specific permissions for this user."),
        related_name="users",
    )
    history = HistoricalRecords()

    objects = UserManager()

    EMAIL_FIELD = "email"
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name", "phone", "cpf", "avatar", "is_seller"]

    tracker = FieldTracker(fields=["email"])

    class Meta:
        verbose_name = _("user")
        verbose_name_plural = _("users")

    def _user_get_permissions(self, user, obj, from_name):
        permissions = set()
        name = f"get_{from_name}_permissions"
        for backend in auth.get_backends():
            if hasattr(backend, name):
                permissions.update(getattr(backend, name)(user, obj))
        return permissions

    def _user_has_perm(self, user, perm, obj):
        """
        A backend can raise `PermissionDenied` to short-circuit permission checking.
        """
        for backend in auth.get_backends():
            if not hasattr(backend, "has_perm"):
                continue
            try:
                if backend.has_perm(user, perm, obj):
                    return True
            except PermissionDenied:
                return False
        return False

    def _user_has_module_perms(self, user, app_label):
        """
        A backend can raise `PermissionDenied` to short-circuit permission checking.
        """
        for backend in auth.get_backends():
            if not hasattr(backend, "has_module_perms"):
                continue
            try:
                if backend.has_module_perms(user, app_label):
                    return True
            except PermissionDenied:
                return False
        return False

    def get_user_permissions(self, obj=None):
        """
        Return a list of permission strings that this user has directly.
        Query all available auth backends. If an object is passed in,
        return only permissions matching this object.
        """
        return self._user_get_permissions(self, obj, "user")

    def get_group_permissions(self, obj=None):
        """
        Return a list of permission strings that this user has through their
        groups. Query all available auth backends. If an object is passed in,
        return only permissions matching this object.
        """
        return self._user_get_permissions(self, obj, "group")

    def get_all_permissions(self, obj=None):
        return self._user_get_permissions(self, obj, "all")

    def has_perm(self, perm, obj=None):
        """
        Return True if the user has the specified permission. Query all
        available auth backends, but return immediately if any backend returns
        True. Thus, a user who has permission from a single auth backend is
        assumed to have permission in general. If an object is provided, check
        permissions for that object.
        """
        # Active superusers have all permissions.
        if self.is_active and self.is_superuser:
            return True

        # Otherwise we need to check the backends.
        return self._user_has_perm(self, perm, obj)

    def has_perms(self, perm_list, obj=None):
        """
        Return True if the user has each of the specified permissions. If
        object is passed, check if the user has all required perms for it.
        """
        if not isinstance(perm_list, Iterable) or isinstance(perm_list, str):
            msg = "perm_list must be an iterable of permissions."
            raise TypeError(msg)
        return all(self.has_perm(perm, obj) for perm in perm_list)

    def has_module_perms(self, app_label):
        """
        Return True if the user has any permissions in the given app label.
        Use similar logic as has_perm(), above.
        """
        # Active superusers have all permissions.
        if self.is_active and self.is_superuser:
            return True

        return self._user_has_module_perms(self, app_label)

    def get_absolute_url(self) -> str:
        """Get URL for user's detail view.

        Returns:
            str: URL for user detail.

        """
        return reverse("users:detail", kwargs={"pk": self.id})

    def clean(self):
        super().clean()
        self.email = self.__class__.objects.normalize_email(self.email)

    def get_full_name(self):
        return self.name

    def get_short_name(self):
        return self.name

    def email_user(self, subject, message, from_email=None, **kwargs):
        """Send an email to this user."""
        send_mail(subject, message, from_email, [self.email], **kwargs)


def next_week():
    return timezone.now() + timezone.timedelta(days=7)


class RegistrationInvite(models.Model):
    """
    Model for inviting admins to a particular company (CNPJ).

    This model is intended for sellers to invite company admins to a specific company.
    The user during registration will be able to accept the invite and join the company
    by providing more information that is going to be looked up at Big Data Corp.
    """

    name = models.CharField(_("Name of User"), max_length=255)
    email = models.EmailField(_("email address"), unique=True)
    phone = PhoneNumberField(
        verbose_name=_("phone"),
        null=True,
        blank=True,
        unique=True,
    )
    user = models.OneToOneField(
        User,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="registration_invite",
    )
    date_joined = models.DateField(null=True, blank=True)
    plan = models.ForeignKey(
        "plans.Plan",
        on_delete=models.PROTECT,
        related_name="registration_invites",
    )
    billing_interval = models.CharField(
        choices=BillingInterval,
        default=BillingInterval.MONTHLY,
    )
    valid_until = models.DateTimeField(
        _("Subscription valid until"),
        null=True,
        blank=True,
    )
    total_amount_micros = models.PositiveBigIntegerField(null=True, blank=True)
    total_discount_micros = models.PositiveBigIntegerField(null=True, blank=True)
    unit_installment_micros = models.PositiveBigIntegerField(null=True, blank=True)
    installments_count = models.PositiveSmallIntegerField(default=1)
    creator = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="created_registration_invites",
    )
    company = models.OneToOneField(
        "companies.Company",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="registration_invites",
    )
    key = models.UUIDField(
        _("Used to give access to registration invite"),
        default=uuid.uuid4,
        editable=False,
        unique=True,
    )
    email_key = models.UUIDField(
        _("Used to confirm if invitee accessed registration invite from email"),
        default=uuid.uuid4,
        editable=False,
        unique=True,
    )
    whatsapp_key = models.UUIDField(
        _("Used to confirm if invitee accessed registration invite from Whatsapp"),
        default=uuid.uuid4,
        editable=False,
        unique=True,
    )
    expires_at = models.DateTimeField(default=next_week)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    history = HistoricalRecords()

    class Meta:
        verbose_name = _("registration invite")
        verbose_name_plural = _("registration invites")

    def __str__(self):
        return str(self.id)

    @property
    def frontend_url(self) -> str:
        return f"{settings.FRONTEND_URL}/cadastro/?chave={self.key}"
