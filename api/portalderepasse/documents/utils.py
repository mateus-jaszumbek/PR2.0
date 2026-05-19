from django.db.models import Max
from django.db.models import OuterRef
from django.db.models import Subquery


def get_latest_documents_queryset(documents_qs):
    """
    Retorna apenas os documentos mais recentes (um por dynamic_field)
    a partir de um queryset de documentos.
    """
    latest_records = documents_qs.filter(
        dynamic_field=OuterRef("dynamic_field"),
    ).order_by("-created_at")
    return documents_qs.annotate(latest_created=Max("created_at")).filter(
        created_at=Subquery(latest_records.values("created_at")[:1]),
    )
