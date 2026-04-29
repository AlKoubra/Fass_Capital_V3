"""Service d'envoi d'emails — SMTP réel ou dev mailbox (fichiers HTML)."""
from __future__ import annotations

import os
import smtplib
import logging
from datetime import datetime
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path

logger = logging.getLogger(__name__)

# Config SMTP (depuis .env ou variables d'environnement)
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM = os.getenv("SMTP_FROM", "noreply@faas-capital.com")
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "FaaS Capital")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5175")

DEV_MAILBOX = Path(__file__).parent / "dev_mailbox"


def _save_dev_email(to: str, subject: str, html: str) -> str:
    """Sauvegarde l'email en HTML dans dev_mailbox/ et retourne le chemin."""
    DEV_MAILBOX.mkdir(exist_ok=True)
    filename = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{to.replace('@','_at_')}.html"
    path = DEV_MAILBOX / filename
    path.write_text(f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>{subject}</title>
<style>body{{font-family:sans-serif;padding:20px;background:#f5f5f5}}
.meta{{background:#e8e8e8;padding:10px;border-radius:6px;margin-bottom:20px;font-size:13px}}
</style></head><body>
<div class="meta"><strong>To:</strong> {to}<br><strong>Subject:</strong> {subject}<br>
<strong>Sent:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</div>
{html}
</body></html>""", encoding="utf-8")
    return str(path)


def send_email(to: str, subject: str, html: str) -> bool:
    """Envoie un email. Fallback vers dev_mailbox si SMTP non configuré."""
    if not SMTP_HOST:
        path = _save_dev_email(to, subject, html)
        logger.info("[DEV MAIL] Email saved: %s", path)
        print(f"[EMAIL DEV] -> {to} | {subject}")
        print(f"[EMAIL DEV]    Fichier: {path}")
        return True

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{SMTP_FROM_NAME} <{SMTP_FROM}>"
        msg["To"] = to
        msg.attach(MIMEText(html, "html", "utf-8"))

        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.ehlo()
            server.starttls()
            if SMTP_USER and SMTP_PASSWORD:
                server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(SMTP_FROM, [to], msg.as_string())

        logger.info("Email sent to %s: %s", to, subject)
        return True
    except Exception as exc:
        logger.error("Email failed to %s: %s", to, exc)
        # Fallback dev mailbox même si SMTP configuré mais échoue
        _save_dev_email(to, subject, html)
        return False


def send_welcome_email(to: str, name: str, role: str, password: str, set_password_token: str) -> bool:
    """Email de bienvenue avec identifiants et lien de connexion."""
    set_password_url = f"{FRONTEND_URL}/set-password?token={set_password_token}"
    login_url = f"{FRONTEND_URL}/login"

    role_labels = {"admin": "Administrateur", "partner": "Partenaire", "client": "Client"}
    role_label = role_labels.get(role, role.capitalize())

    role_colors = {"admin": "#dc2626", "partner": "#7c3aed", "client": "#2563eb"}
    color = role_colors.get(role, "#2563eb")

    html = f"""
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bienvenue sur FaaS Capital</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 20px">
<tr><td align="center">
<table width="100%" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)">

  <!-- Header -->
  <tr><td style="background:linear-gradient(135deg,#1e3a5f,{color});padding:40px 40px 32px;text-align:center">
    <div style="width:56px;height:56px;background:rgba(255,255,255,.15);border-radius:14px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px">
      <span style="color:#fff;font-size:22px;font-weight:900">FC</span>
    </div>
    <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700">Bienvenue sur FaaS Capital</h1>
    <p style="margin:8px 0 0;color:rgba(255,255,255,.75);font-size:14px">Votre compte a été créé par un administrateur</p>
  </td></tr>

  <!-- Body -->
  <tr><td style="padding:36px 40px">
    <p style="margin:0 0 24px;color:#374151;font-size:15px">Bonjour <strong>{name}</strong>,</p>
    <p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6">
      Un compte a été créé pour vous sur la plateforme <strong>FaaS Capital</strong>.
      Voici vos identifiants de connexion :
    </p>

    <!-- Credentials box -->
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:24px;margin:0 0 28px">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #e2e8f0">
            <span style="color:#9ca3af;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.5px">Rôle</span><br>
            <span style="display:inline-block;margin-top:4px;padding:3px 10px;background:{color}15;color:{color};border-radius:20px;font-size:13px;font-weight:600">{role_label}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #e2e8f0">
            <span style="color:#9ca3af;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.5px">Email</span><br>
            <span style="margin-top:4px;display:block;color:#1f2937;font-size:15px;font-weight:500">{to}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:12px 0 0">
            <span style="color:#9ca3af;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.5px">Mot de passe temporaire</span><br>
            <span style="margin-top:4px;display:block;color:#1f2937;font-size:18px;font-weight:700;font-family:monospace;letter-spacing:2px">{password}</span>
          </td>
        </tr>
      </table>
    </div>

    <!-- CTA primary -->
    <div style="text-align:center;margin:0 0 16px">
      <a href="{set_password_url}"
         style="display:inline-block;padding:14px 32px;background:{color};color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;border-radius:10px">
        Définir mon mot de passe
      </a>
    </div>
    <p style="text-align:center;margin:0 0 28px">
      <a href="{login_url}" style="color:{color};font-size:13px;text-decoration:none">
        Ou se connecter directement →
      </a>
    </p>

    <!-- Warning -->
    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:14px 16px;margin:0 0 24px">
      <p style="margin:0;color:#92400e;font-size:13px;line-height:1.5">
        <strong>Important :</strong> Le lien de définition de mot de passe est valable <strong>48 heures</strong>.
        Pour des raisons de sécurité, changez votre mot de passe dès votre première connexion.
      </p>
    </div>

    <p style="margin:0;color:#6b7280;font-size:13px;line-height:1.6">
      Si vous n'attendiez pas cet email, ignorez-le ou contactez votre administrateur.
    </p>
  </td></tr>

  <!-- Footer -->
  <tr><td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 40px;text-align:center">
    <p style="margin:0;color:#9ca3af;font-size:12px">
      © 2024 FaaS Capital · Financial AI Analysis System<br>
      Cet email a été envoyé automatiquement, merci de ne pas y répondre.
    </p>
  </td></tr>

</table>
</td></tr>
</table>
</body></html>
"""
    return send_email(to, "Bienvenue sur FaaS Capital — Vos identifiants de connexion", html)
