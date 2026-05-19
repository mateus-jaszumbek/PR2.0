import re
import string


def format_only_numbers(value: str) -> str:
    return re.sub(r"\D", "", value)


def remove_punctuation(value: str) -> str:
    return re.sub(f"[{re.escape(string.punctuation)}]", "", value.strip())


def normalize_dynamic_values(data: dict) -> dict:
    """
    Normalize CPF and CNPJ from received data
    """
    dynamic_values = data.get("dynamic_values", [])
    for dynamic_value in dynamic_values:
        if dynamic_value.get("field").type in ("cpf", "cnpj", "phone"):
            dynamic_value["value"] = format_only_numbers(dynamic_value.get("value"))

    return data
