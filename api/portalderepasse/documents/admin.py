from django.contrib import admin

from portalderepasse.documents.models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    pass
