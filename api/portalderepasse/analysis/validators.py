from django.db.models import Q
from django.utils.translation import gettext as _
from rest_framework.exceptions import ValidationError

from portalderepasse.analysis.models import AnalysisDynamicFieldValue
from portalderepasse.dynamic_fields.models import DynamicField


class MigrateValidator:
    def __init__(self, analysis):
        self.analysis = analysis
        self.errors = []

    def validate(self):
        self.validate_not_migrated_analysis()
        self.validate_can_fill_requirement_contract_fields()
        self.validate_can_fill_requirement_contract_documents()
        self.validate_analysis_values_fits_contract_fields()

        if self.errors:
            raise ValidationError({"details": self.errors})

    def validate_not_migrated_analysis(self):
        if self.analysis.was_migrated_at:
            self.errors.append(_("Analysis already migrated."))

    def validate_can_fill_requirement_contract_fields(self):
        requirement_fields = DynamicField.objects.filter(
            Q(
                company=self.analysis.company,
                module=DynamicField.CONTRACTS,
                is_required=True,
                is_active=True,
            )
            & ~Q(type="document"),
        )

        analysis_values = self.analysis.dynamic_values.select_related("field")

        for field in requirement_fields:
            found_correspondent_analysis_value = any(
                value for value in analysis_values if value.field.name == field.name
            )

            if not found_correspondent_analysis_value:
                self.errors.append(
                    _(
                        "You need to fill this correspondent contract "
                        "required field in migrating analysis: {field_name}",
                    ).format(field_name=field.name),
                )

    def validate_can_fill_requirement_contract_documents(self):
        requirement_documents = DynamicField.objects.filter(
            company=self.analysis.company,
            module=DynamicField.CONTRACTS,
            is_required=True,
            is_active=True,
            type="document",
        )

        analysis_documents = self.analysis.documents.select_related("dynamic_field")

        for document in requirement_documents:
            found_correspondent_analysis_document = any(
                value
                for value in analysis_documents
                if value.dynamic_field.name == document.name
            )

            if not found_correspondent_analysis_document:
                self.errors.append(
                    _(
                        "You need to upload this correspondent contract required "
                        "document in migrating analysis: {field_name}",
                    ).format(field_name=document.name),
                )

    def validate_analysis_values_fits_contract_fields(self):
        contract_dynamic_fields = DynamicField.objects.filter(
            module=DynamicField.CONTRACTS,
            company=self.analysis.company,
            is_active=True,
        )

        analysis_dynamic_values = self.analysis.dynamic_values.all()
        for field in contract_dynamic_fields:
            value = next(
                (
                    analysis_value
                    for analysis_value in analysis_dynamic_values
                    if analysis_value.field.name == field.name
                ),
                None,
            )

            if value:
                self.validate_correspondent_field(value, field)

    def validate_correspondent_field(
        self,
        from_field_value: AnalysisDynamicFieldValue,
        to_field: DynamicField,
    ):
        if from_field_value.field.type != to_field.type:
            self.errors.append(
                _("'{field_name}' field is not from same type.").format(
                    field_name=from_field_value.field.name,
                ),
            )
        if (
            to_field.type == "text"
            and len(from_field_value.value) > to_field.max_length
        ):
            self.errors.append(
                _(
                    "Value of '{field_name}' analysis field "
                    "exceed max contract field length.",
                ).format(field_name=from_field_value.field.name),
            )
        if (
            to_field.type == "select"
            and from_field_value.value not in to_field.select_options
        ):
            self.errors.append(
                _("'{value}' is not in contract field select options.").format(
                    value=from_field_value.value,
                ),
            )


def validate_columns_name(
    columns,
    company,
):
    dynamic_fields = DynamicField.objects.filter(
        name__in=columns,
        company=company,
        is_active=True,
    )
    dynamic_field_names = [field.name for field in dynamic_fields]
    invalid_fields = [name for name in columns if name not in dynamic_field_names]
    if invalid_fields:
        raise ValidationError(
            {
                "columns": _(
                    "The following dynamic fields are invalid: {fields}.",
                ).format(fields=", ".join(invalid_fields)),
            },
        )
