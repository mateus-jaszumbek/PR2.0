from django.contrib import admin

from portalderepasse.customers.models import Customer
from portalderepasse.customers.models import CustomerDynamicField
from portalderepasse.customers.models import CustomerDynamicFieldValue


class CustomerDynamicFieldValueInline(admin.TabularInline):
    model = CustomerDynamicFieldValue
    extra = 1  # Number of empty rows to display
    fields = ["field", "value", "creator"]
    autocomplete_fields = ["field"]  # Improves usability with a search widget


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "company",
        "created_at",
        "updated_at",
    ]
    search_fields = [
        "id",
        "company__name",  # Assuming Company has a 'name' field
    ]
    list_filter = [
        "company",
        "created_at",
    ]
    date_hierarchy = "created_at"
    inlines = [CustomerDynamicFieldValueInline]  # Defined below

    # Optional: Display dynamic field values in the detail view
    readonly_fields = ["dynamic_field_values_display"]

    @admin.display(
        description="Dynamic Field Values",
    )
    def dynamic_field_values_display(self, obj):
        """Display dynamic field values in a readable format."""
        values = obj.dynamic_values.all()
        return (
            "\n".join([f"{value.field.name}: {value.value}" for value in values])
            or "No dynamic values"
        )


@admin.register(CustomerDynamicFieldValue)
class CustomerDynamicFieldValueAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "customer",
        "field",
        "value",
    ]
    search_fields = [
        "customer__name",
        "field__name",
        "value",
    ]
    list_filter = [
        "field",
        "customer__company",
    ]
    autocomplete_fields = [
        "customer",
        "field",
    ]  # Searchable dropdowns for customer and field


@admin.register(CustomerDynamicField)
class CustomerDynamicFieldAdmin(admin.ModelAdmin):
    pass
