from modeltranslation.translator import TranslationOptions
from modeltranslation.translator import translator

from portalderepasse.users.models import Permission
from portalderepasse.users.models import PermissionModule


class PermissionOptions(TranslationOptions):
    fields = ("name",)


class PermissionModuleOptions(TranslationOptions):
    fields = ("name",)


translator.register(Permission, PermissionOptions)
translator.register(PermissionModule, PermissionModuleOptions)
