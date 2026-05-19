from portalderepasse.analysis.models import Analysis
from portalderepasse.contracts.models import Contract


def validate_objs_key_belongs_to_company(company, key):
    try:
        company.analysis.get(key=key)
    except Analysis.DoesNotExist:
        try:
            company.contracts.get(key=key)
        except Contract.DoesNotExist:
            raise PermissionError(
                "The provided key does not belongs to any companies register.",
            )
