import smtplib

from django.core.mail import send_mail
from django.template.loader import get_template
from django.template.loader import render_to_string
from django.utils.translation import gettext as _
from djoser.email import PasswordResetEmail


class CustomPasswordResetEmail(PasswordResetEmail):
    template_name = "emails/users/password_reset.html"

    def send(self, to, *args):
        context = self.get_context_data()

        message = render_to_string("emails/users/password_reset.txt", context)
        html_message = get_template(self.template_name).render(context)

        try:
            send_mail(
                subject=_("Reset Portal de Repasse password."),
                recipient_list=to,
                fail_silently=False,
                message=message,
                from_email=None,
                html_message=html_message,
            )
        except smtplib.SMTPException:
            # TODO: Check with team : Add logic here to deal with smtp exception
            pass
