from datetime import datetime

import pandas as pd
from django_cpf_cnpj.cpf import CPF

from portalderepasse.dynamic_fields.models import DynamicField


def build_number_column(data):
    return [obj["number"] for obj in data]


def build_name_column(data):
    result = []

    for row in data:
        customers = row["customers"]
        if customers:
            names = [customer["name"] for customer in customers]
            result.append(", ".join(names))
        else:
            result.append("")

    return result


def build_cpf_column(data):
    result = []

    for row in data:
        customers = row["customers"]
        cpfs = []
        for customer in customers:
            value = customer["cpf"]
            cpf = CPF(value)
            cpfs.append(cpf.format())
        result.append(", ".join(cpfs))

    return result


def build_created_at_column(data):
    result = []

    format_out = "%d/%m/%Y"
    for row in data:
        created_at = row["created_at"]
        created_at_formatted = datetime.fromisoformat(created_at).strftime(format_out)
        result.append(created_at_formatted)

    return result


def build_group_column(data):
    result = []

    for row in data:
        if row["current_group"]:
            group = row["current_group"]["name"]
            result.append(group)
        else:
            result.append("")

    return result


def build_stage_column(data):
    result = []

    for row in data:
        if row["current_stage"]:
            stage = row["current_stage"]["name"]
            result.append(stage)
        else:
            result.append("")

    return result


def build_progress_column(data):
    return [obj["current_progress_percent"] or "" for obj in data]


def build_responsible_users_column(data):
    result = []

    for row in data:
        responsible_users = row["responsible_users"]
        if responsible_users:
            names = [user["name"] for user in responsible_users]
            result.append(", ".join(names))
        else:
            result.append("")

    return result


def build_deadline_column(data):
    result = []

    format_out = "%d/%m/%Y"
    for row in data:
        if row.get("current_deadline_at"):
            stage = row["current_deadline_at"]
            deadline_at_formatted = stage.strftime(format_out)
            result.append(deadline_at_formatted)
        else:
            result.append("")

    return result


def build_dynamic_field_column(data, column_name, company):
    results = []

    format_out = "%d/%m/%Y"

    for row in data:
        try:
            dynamic_field = DynamicField.objects.get(
                company=company,
                name=column_name,
                module="analysis",
            )

            field_value = ""
            for value in row["dynamic_values"]:
                if value["field"] == dynamic_field.id:
                    if column_name in ["Data vencimento avaliação"]:
                        field_value = datetime.fromisoformat(value["value"]).strftime(
                            format_out,
                        )
                    else:
                        field_value = value["value"]
                    continue

            results.append(field_value)
        except DynamicField.DoesNotExist:
            results.append("")

    return results


def build_csv(data, columns, company):
    columns_config = {
        "number": {
            "function": build_number_column,
            "display_name": "Número",
            "position": 1,
        },
        "name": {
            "function": build_name_column,
            "display_name": "Nome",
            "position": 2,
        },
        "cpf": {
            "function": build_cpf_column,
            "display_name": "CPF",
            "position": 3,
        },
        "created_at": {
            "function": build_created_at_column,
            "display_name": "Dt. cadastro",
            "position": 4,
        },
        "Data vencimento avaliação": {
            "display_name": "Dt. vencimento",
            "position": 5,
        },
        "group": {
            "function": build_group_column,
            "display_name": "Grupo",
            "position": 6,
        },
        "stage": {
            "function": build_stage_column,
            "display_name": "Etapa",
            "position": 7,
        },
        "progress": {
            "function": build_progress_column,
            "display_name": "Progresso (%)",
            "position": 8,
        },
        "responsible_users": {
            "function": build_responsible_users_column,
            "display_name": "Responsáveis",
            "position": 9,
        },
        "deadline": {
            "function": build_deadline_column,
            "display_name": "Prazo",
            "position": 10,
        },
        "UF do imóvel": {
            "display_name": "UF do imóvel",
            "position": 11,
        },
        "Cidade do imóvel": {
            "display_name": "Cidade do imóvel",
            "position": 12,
        },
    }

    dynamics_field_names = columns.pop("dynamics_field_names")
    property_field_names = columns.pop("property_field_names")

    columns_data = {}
    for column_name in property_field_names:
        columns_data[columns_config[column_name]["display_name"]] = columns_config[
            column_name
        ]["function"](data)

    for column_name in dynamics_field_names:
        columns_data[columns_config[column_name]["display_name"]] = (
            build_dynamic_field_column(data, column_name, company)
        )

    df = pd.DataFrame(columns_data)

    column_order = []
    for index in range(len(columns_config) + 1):
        for column_name, config in columns_config.items():
            if (
                config["position"] == index
                and column_name in property_field_names + dynamics_field_names
            ):
                column_order.append(config["display_name"])

    df = df[column_order]

    return df.to_csv(index=False, sep="\t")
