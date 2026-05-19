from allauth.account.decorators import secure_admin_login
from django.conf import settings
from django.contrib import admin
from django.contrib.auth import admin as auth_admin
from django.utils.translation import gettext_lazy as _

from .forms import UserAdminChangeForm
from .forms import UserAdminCreationForm
from .models import Group
from .models import Permission
from .models import PermissionModule
from .models import RegistrationInvite
from .models import User

if settings.DJANGO_ADMIN_FORCE_ALLAUTH:
    # Force the `admin` sign in process to go through the `django-allauth` workflow:
    # https://docs.allauth.org/en/latest/common/admin.html#admin
    admin.autodiscover()
    admin.site.login = secure_admin_login(admin.site.login)  # type: ignore[method-assign]


@admin.register(User)
class UserAdmin(auth_admin.UserAdmin):
    form = UserAdminChangeForm
    add_form = UserAdminCreationForm
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        (
            _("Personal info"),
            {"fields": ("name", "avatar", "cpf", "phone", "language_preference")},
        ),
        (
            _("Permissions"),
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_seller",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                ),
            },
        ),
        (
            _("Verifications"),
            {
                "fields": (
                    "verified_email",
                    "verified_email_at",
                    "verified_phone",
                    "verified_phone_at",
                ),
            },
        ),
        (
            None,
            {
                "fields": (
                    "deleted_at",
                    "deleted_by",
                ),
            },
        ),
        (_("Important dates"), {"fields": ("last_login", "date_joined")}),
    )
    list_display = ["id", "email", "name", "is_superuser"]
    search_fields = ["name"]
    ordering = ["id"]
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("name", "email", "cpf", "phone", "password1", "password2"),
            },
        ),
    )


@admin.register(RegistrationInvite)
class RegistrationInviteAdmin(admin.ModelAdmin):
    list_display = ["id", "company", "creator", "created_at", "expires_at", "key"]
    search_fields = ["key"]
    ordering = ["id"]
    list_filter = ["company"]


@admin.register(PermissionModule)
class PermissionModuleAdmin(admin.ModelAdmin):
    list_display = ["id", "code", "name"]


@admin.register(Permission)
class PermissionAdmin(admin.ModelAdmin):
    search_fields = ["id", "name", "codename"]
    list_display = [
        "id",
        "permission_module__name",
        "codename",
        "name",
        "is_staff_permission",
    ]
    list_filter = ["permission_module__name"]


@admin.register(Group)
class GroupAdmin(admin.ModelAdmin):
    search_filters = ["name"]
    list_filter = ["company__full_name"]
    list_display = ["id", "company__full_name", "name"]
