"""Shared look for every e-mail the portal sends (table based, inline styles, so Gmail and Outlook draw it the same)."""

from html import escape

ORANGE, GREY = "#ea580c", "#44403c"
_FONT = "font-family:Arial,Helvetica,sans-serif;color:#1c1917;"


def esc(value: object) -> str:
    return escape(str(value))


def button(label: str, url: str) -> str:
    return (
        '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 8px;"><tr>'
        f'<td style="background:{ORANGE};border-radius:8px;"><a href="{esc(url)}" style="display:inline-block;padding:12px 26px;color:#ffffff;'
        f'text-decoration:none;font-weight:bold;font-size:14px;">{esc(label)}</a></td></tr></table>'
    )


def highlight(inner: str, center: bool = False) -> str:
    align = "text-align:center;" if center else ""
    return (
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
        f'style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;{align}"><tr><td style="padding:16px 18px;font-size:14px;">{inner}</td></tr></table>'
    )


def details(rows: list[tuple[str, str]]) -> str:
    """A label/value table; values are escaped here."""
    last = len(rows) - 1
    cells = "".join(
        f'<tr><td style="padding:10px 16px;color:#78716c;width:130px;{"" if i == last else "border-bottom:1px solid #f0ebe4;"}">{esc(k)}</td>'
        f'<td style="padding:10px 16px;font-weight:bold;{"" if i == last else "border-bottom:1px solid #f0ebe4;"}">{esc(v)}</td></tr>'
        for i, (k, v) in enumerate(rows)
    )
    return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e7e2db;border-radius:8px;font-size:14px;">{cells}</table>'


def p(text: str, top: int = 14) -> str:
    """A paragraph. `text` is HTML the caller has already escaped."""
    return f'<p style="margin:{top}px 0 0;">{text}</p>'


def wrap(eyebrow: str, title: str, body: str, footer: str, color: str = ORANGE) -> str:
    """The whole message: coloured header band, the body, a footer. `body` and `footer` are HTML the caller built with esc()."""
    return (
        '<html><body style="margin:0;padding:20px 12px;background:#ece8e3;">'
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;{_FONT}">'
        f'<tr><td style="background:{color};padding:22px 28px;color:#ffffff;"><div style="font-size:12px;letter-spacing:1.5px;text-transform:uppercase;opacity:.85;">{esc(eyebrow)}</div>'
        f'<div style="font-size:22px;font-weight:bold;margin-top:6px;">{esc(title)}</div></td></tr>'
        f'<tr><td style="padding:28px;font-size:15px;line-height:1.6;">{body}</td></tr>'
        f'<tr><td style="background:#faf8f5;padding:16px 28px;font-size:12px;color:#78716c;border-top:1px solid #eee6dc;">{footer}</td></tr>'
        "</table></body></html>"
    )


HR_SIGNOFF = "Warm regards,<br><b>Human Resources</b><br>"
AUTO_FOOTER = "AutomationEdge &middot; This is an automated message, please do not reply."
CONFIDENTIAL_FOOTER = "AutomationEdge &middot; This e-mail and its attachment are confidential."
