import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from config import get_settings

settings = get_settings()


def send_email(to_email: str, subject: str, body: str, html_body: str = None) -> dict:
    """
    Send email via SMTP.
    Falls back to demo mode if credentials not configured.
    
    Args:
        to_email: Recipient email address
        subject: Email subject
        body: Plain text body
        html_body: Optional HTML body
        
    Returns:
        dict with keys: sent (bool), provider (str), to (str), status (str), error (str if any)
    """
    
    # If no email credentials configured, return demo response
    if not settings.email_from or not settings.email_password:
        return {
            "sent": True, 
            "provider": "fallback_demo", 
            "to": to_email, 
            "subject": subject, 
            "status": "demo_mode",
            "message": "Email would be sent to: " + to_email
        }
    
    try:
        # Create message
        message = MIMEMultipart("alternative")
        message["Subject"] = subject
        message["From"] = settings.email_from
        message["To"] = to_email
        
        # Attach plain text part
        part1 = MIMEText(body, "plain")
        message.attach(part1)
        
        # Attach HTML part if provided
        if html_body:
            part2 = MIMEText(html_body, "html")
            message.attach(part2)
        
        # Send via SMTP
        with smtplib.SMTP(settings.smtp_server, settings.smtp_port) as server:
            server.starttls()
            server.login(settings.email_from, settings.email_password)
            server.sendmail(settings.email_from, to_email, message.as_string())
        
        return {
            "sent": True,
            "provider": "smtp",
            "to": to_email,
            "subject": subject,
            "status": "sent",
            "server": settings.smtp_server
        }
        
    except smtplib.SMTPAuthenticationError as e:
        return {
            "sent": False,
            "provider": "smtp",
            "to": to_email,
            "status": "auth_failed",
            "error": "Email authentication failed. Check EMAIL_FROM and EMAIL_PASSWORD."
        }
    except smtplib.SMTPException as e:
        return {
            "sent": False,
            "provider": "smtp",
            "to": to_email,
            "status": "smtp_error",
            "error": f"SMTP error: {str(e)}"
        }
    except Exception as e:
        return {
            "sent": False,
            "provider": "smtp",
            "to": to_email,
            "status": "error",
            "error": f"Email sending failed: {str(e)}"
        }

