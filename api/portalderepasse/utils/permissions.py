from rest_framework import permissions

from portalderepasse.users.auth_backends import CustomDjangoModelPermissions


class IsCompanyAdmin(permissions.BasePermission):
    """
    Permission only company admin users
    """

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.membership.is_admin


class IsCompanyAdminOrHasInviteToken(permissions.BasePermission):
    """
    Permission only company admin users or request has invite JWT token
    """

    def has_permission(self, request, view):
        # TODO: verify JWT token
        return True


class IsSellerUser(permissions.BasePermission):
    """
    Seller permission to allow only sellers/staff to access the resource in the system
    """

    def has_permission(self, request, view):
        if bool(request.user and request.user.is_staff):
            return True
        return request.user.is_authenticated and request.user.is_seller


class IsCompanyAdminOrHasDjangoPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        return IsCompanyAdmin().has_permission(
            request,
            view,
        ) or CustomDjangoModelPermissions().has_permission(request, view)


class KeyInQueryParamsPermission(permissions.BasePermission):
    """
    Object-level permission to allow anonymous users to edit objects
    Assumes the request has a query param `key` and object has an `key` attribute
    """

    def has_object_permission(self, request, view, obj):
        if request.user.is_authenticated and request.user.is_staff:
            return True

        try:
            return str(obj.key) == request.query_params.get("key")
        except AttributeError:
            return False


class UsersCompanySubscriptionHasAnalysisModuleAvailable(permissions.BasePermission):
    def has_permission(self, request, view):
        if bool(request.user and request.user.is_staff):
            return True

        company = request.user.membership.company
        return company.active_subscription.is_analyze_module_available


class UsersCompanySubscriptionHasContractModuleAvailable(permissions.BasePermission):
    def has_permission(self, request, view):
        if bool(request.user and request.user.is_staff):
            return True

        company = request.user.membership.company
        return company.active_subscription.is_contract_module_available


class HasAnalysisExportPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        if bool(request.user and request.user.is_staff):
            return True

        return request.user.has_perm("can_export_analyses")


class HasContractExportPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        if bool(request.user and request.user.is_staff):
            return True

        return request.user.has_perm("can_export_contracts")
