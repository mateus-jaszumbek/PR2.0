from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("plans", "0020_remove_plan_insert_insert_remove_plan_update_update_and_more"),
    ]

    operations = [
        migrations.RenameField(
            model_name="plan",
            old_name="is_client_module_available",
            new_name="is_customer_portal_available",
        ),
    ]
