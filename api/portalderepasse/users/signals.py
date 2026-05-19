import smtplib
from contextlib import suppress

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.db.models.signals import post_save
from django.db.models.signals import pre_save
from django.dispatch import receiver
from django.template.loader import get_template
from django.template.loader import render_to_string
from django.utils import crypto
from django.utils import timezone
from django.utils.translation import gettext as _

User = get_user_model()


@receiver(pre_save, sender=User)
def verify_email_user_has_updated(sender, instance, **kwargs):
    """
    When user email update, switch verified_email to false
    and generate new opt code to be used in post save signal
    """

    if instance.id and instance.tracker.has_changed("email"):
        instance.verified_email = False
        instance.email_otp_code = crypto.get_random_string(6, "0123456789")
        instance.email_otp_code_sent_at = timezone.now()


@receiver(post_save, sender=User)
def resent_email_verification_email(sender, instance, created, **kwargs):
    if not created and instance.tracker.has_changed("email"):
        context = {
            "frontend_url": f"{settings.FRONTEND_URL}"
            f"/validar-email/?otp_code={instance.email_otp_code}",
        }
        message = render_to_string("emails/users/verify_email.txt", context)
        html_message = get_template("emails/users/verify_email.html").render(
            context,
        )

        with suppress(smtplib.SMTPException):
            send_mail(
                subject=_("Email verify Portal de Repasse."),
                recipient_list=[instance.email],
                fail_silently=False,
                message=message,
                from_email=None,
                html_message=html_message,
            )
