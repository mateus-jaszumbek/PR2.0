import json
import logging

import requests
from django.conf import settings

from portalderepasse.communications.models import Communication


def send_whatsapp(phone: str, communication: Communication):
    ZAPIWhatsappSender(phone=phone, communication=communication).send()


class ZAPIWhatsappSender:
    base_url = (
        f"{settings.Z_API.get('BASE_URL')}/instances/{settings.Z_API.get('INSTANCE')}"
        f"/token/{settings.Z_API.get('INSTANCE_TOKEN')}/send-text"
    )
    headers = {
        "Content-Type": "application/json",
        "Client-Token": settings.Z_API.get("CLIENT_TOKEN"),
    }

    def __init__(self, phone: str, communication: Communication):
        self.phone = phone
        self.communication = communication

    @property
    def formatted_phone(self):
        return str(self.phone).replace("+", "")

    def build_payload(self):
        payload = {
            "phone": self.formatted_phone,
            "message": self.communication.whatsapp_body,
        }

        return {key: value for key, value in payload.items() if value}

    def send(self):
        response = requests.post(
            url=self.base_url,
            json=self.build_payload(),
            headers=self.headers,
        )
        response_payload = json.loads(response.text)

        if response_payload.get("error"):
            logging.error(response_payload.get("error"))
