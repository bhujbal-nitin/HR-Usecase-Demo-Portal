"""Asking for access from the login page: a person gives their name and e-mail, an admin approves or rejects, and the answer goes to that e-mail.

Approving makes the user (a normal user with the default login access unless the admin changes it) and e-mails the user name and a generated password.
"""

import html
import logging
import re
import secrets
import threading
import time
from datetime import datetime

from app.core.config import Settings
from app.core.exceptions import AppError, ConflictError, IntegrationError, NotFoundError, ValidationFailedError
from app.integrations.mailer import Mailer
from app.repositories.access_request_repository import AccessRequestRepository
from app.repositories.user_repository import UserRepository
from app.services import mail_templates as mt
from app.services.user_admin_service import UserAdminService

logger = logging.getLogger(__name__)

_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_PHONE = re.compile(r"^[0-9+()\-.\s]{6,30}$")
PER_HOUR = 5  # sign-up requests one address (computer) may send in an hour
MAX_PENDING = 200
COMPANY_DOMAINS = {"automationedge.com", "valuedx.com"}  # requests from these keep going to ACCESS_APPROVER_EMAILS


class TooManyRequests(AppError):
    status_code = 429


class SignupUnavailable(AppError):
    status_code = 503


def request_view(row: dict) -> dict:
    def iso(value):
        return value.isoformat() if value else None

    return {
        "id": row["id"], "email": row["email"], "fullName": row["full_name"], "status": row["status"],
        "requestedAt": iso(row["requested_at"]), "decidedAt": iso(row["decided_at"]), "decidedBy": row["decided_by"], "username": row["username"],
        "phone": row.get("phone", ""), "country": row.get("country", ""),
    }


class AccessRequestService:
    def __init__(self, settings: Settings, repository: AccessRequestRepository | None, users: UserRepository, user_admin: UserAdminService, mailer: Mailer):
        self._settings = settings
        self._repo = repository
        self._users = users
        self._admin = user_admin
        self._mailer = mailer
        self._seen: dict[str, list[float]] = {}
        self._lock = threading.Lock()

    def start_schema(self) -> None:
        if self._repo is None:
            return
        try:
            self._repo.ensure_schema()
        except Exception as exc:  # noqa: BLE001 - a database that is down must not stop the portal
            logger.error("Access request table is not ready: %s", exc)

    def _store(self) -> AccessRequestRepository:
        if self._repo is None:
            raise SignupUnavailable("Requesting access is not available on this portal.")
        return self._repo

    def _throttle(self, client: str) -> None:
        now = time.monotonic()
        with self._lock:
            recent = [t for t in self._seen.get(client, []) if now - t < 3600]
            if len(recent) >= PER_HOUR:
                raise TooManyRequests("Too many requests from this computer. Please try again later.")
            self._seen[client] = [*recent, now]

    # ---------------------------------------------------------------- the person asking
    def submit(self, full_name: str, email: str, client: str, phone: str = "", country: str = "") -> None:
        """Record a request. Asking twice with the same e-mail while one is waiting does nothing more (and says nothing different)."""
        store = self._store()
        name, address = " ".join(full_name.split()), email.strip().lower()
        phone, country = " ".join(phone.split()), " ".join(country.split())
        if len(name) < 2:
            raise ValidationFailedError("Please enter your name.")
        if len(re.sub(r"\D", "", phone)) < 6 or not _PHONE.match(phone):
            raise ValidationFailedError("Please enter a valid phone number.")
        if not _EMAIL.match(address) or len(address) > 200:
            raise ValidationFailedError("Please enter a valid business e-mail address.")
        if not country or len(country) > 100:
            raise ValidationFailedError("Please select your country.")
        self._throttle(client)
        try:
            if store.pending_for(address) is not None:
                return
            if sum(1 for r in store.list_all() if r["status"] == "pending") >= MAX_PENDING:
                raise SignupUnavailable("Too many requests are waiting. Please try again later.")
            store.add(address, name, phone, country)
            self._notify_approvers(name, address, phone, country)
        except AppError:
            raise
        except Exception as exc:  # noqa: BLE001
            logger.error("Access request from %s was not saved: %s", address, exc)
            raise SignupUnavailable("Your request could not be saved. Please try again later.") from exc

    @staticmethod
    def _addresses(text: str) -> list[str]:
        found = [a.strip() for a in re.split(r"[,;\s]+", text) if a.strip()]
        return [a for a in dict.fromkeys(found) if _EMAIL.match(a)]

    def _approvers(self) -> list[str]:
        return self._addresses(self._settings.access_approver_emails)

    @staticmethod
    def _is_company_address(email: str) -> bool:
        return email.rsplit("@", 1)[-1].lower() in COMPANY_DOMAINS

    def _notify_approvers(self, name: str, email: str, phone: str, country: str) -> None:
        """Tell the approvers named in ACCESS_APPROVER_EMAILS that a request is waiting. Never fails the request itself."""
        if not self._mailer.is_configured():
            return
        portal_url = self._settings.portal_url.strip().rstrip("/")
        if not self._is_company_address(email):
            self._notify_other_domain(name, email, phone, country, portal_url)
            return
        approvers = self._approvers()
        if not approvers:
            return
        body = self._waiting_mail(name, email, phone, country, portal_url)

        def send_all() -> None:
            for to in approvers:
                try:
                    self._mailer.send(to, "New access request for the HR AI Agents portal", body)
                except Exception as exc:  # noqa: BLE001 - one bad address must not stop the others
                    logger.warning("Approver note to %s was not sent: %s", to, exc)

        threading.Thread(target=send_all, daemon=True).start()

    def _notify_other_domain(self, name: str, email: str, phone: str, country: str, portal_url: str) -> None:
        """An e-mail from outside automationedge.com / valuedx.com: one mail to the OTHER_DOMAIN_TO_EMAILS people with OTHER_DOMAIN_BCC_EMAILS hidden."""
        to = self._addresses(self._settings.other_domain_to_emails)
        bcc = [a for a in self._addresses(self._settings.other_domain_bcc_emails) if a not in to]
        if not to and not bcc:
            return
        body = self._waiting_mail(name, email, phone, country, portal_url, outside=True)

        def send_once() -> None:
            try:
                self._mailer.send(", ".join(to), "New access request for the HR AI Agents portal", body, bcc=", ".join(bcc))
            except Exception as exc:  # noqa: BLE001
                logger.warning("Note about the request from %s was not sent: %s", email, exc)

        threading.Thread(target=send_once, daemon=True).start()

    def pending_count(self) -> int:
        return sum(1 for r in self._store().list_all() if r["status"] == "pending")

    # ---------------------------------------------------------------- the admin
    def list_requests(self) -> list[dict]:
        return [request_view(r) for r in self._store().list_all()]

    def approve(self, request_id: int, admin: str, role: str, access_type: str, access_days: int | None, expires_at: datetime | None) -> dict:
        store = self._store()
        row = self._pending(request_id)
        if not self._mailer.is_configured():
            raise IntegrationError("SMTP", "not configured, so the login details cannot be e-mailed (set the SMTP settings in .env)")

        username = row["email"]  # the full e-mail address is the user name
        if self._users.get(username) is not None:
            raise ConflictError(f"{username} already has an account.")
        password = secrets.token_urlsafe(9)
        self._admin.create(username, row["full_name"], password, role, access_type=access_type, access_days=access_days, expires_at=expires_at, must_change_password=True)
        try:
            self._mailer.send(row["email"], "Your HR AI Agents portal access", self._approved_mail(row["full_name"], username, password, self._settings.portal_url.strip().rstrip("/"), self._access_line(access_type, access_days, expires_at)))
        except Exception:
            self._users.delete(username)  # nobody has the password, so do not leave the user behind
            raise
        store.decide(request_id, "approved", admin, username)
        return request_view(store.get(request_id))

    def reject(self, request_id: int, admin: str) -> dict:
        store = self._store()
        row = self._pending(request_id)
        store.decide(request_id, "rejected", admin, None)
        emailed = True
        try:
            self._mailer.send(row["email"], "Your HR AI Agents portal request", self._rejected_mail(row["full_name"]))
        except Exception as exc:  # noqa: BLE001 - the decision stands even if the note could not be sent
            logger.warning("Rejection note to %s was not sent: %s", row["email"], exc)
            emailed = False
        return {**request_view(store.get(request_id)), "emailed": emailed}

    def _pending(self, request_id: int) -> dict:
        row = self._store().get(request_id)
        if row is None:
            raise NotFoundError("That request was not found.")
        if row["status"] != "pending":
            raise ConflictError(f"That request was already {row['status']}.")
        return row

    # ---------------------------------------------------------------- the e-mails
    @staticmethod
    def _access_line(access_type: str, access_days: int | None, expires_at: datetime | None) -> str:
        if access_type == "days" and access_days:
            return f"{access_days} days, starting from your first sign-in."
        if access_type == "date" and expires_at:
            return f"until {expires_at.strftime('%d %B %Y')}."
        return ""

    @staticmethod
    def _approved_mail(full_name: str, username: str, password: str, portal_url: str = "", access_line: str = "") -> str:
        body = (
            f'<p style="margin:0;">Hello <b>{mt.esc(full_name)}</b>,</p>'
            + mt.p("Good news. Your request for the HR AI Agents portal has been approved. Use these details to sign in:", 14)
            + '<div style="margin-top:18px;">'
            + mt.highlight(
                '<div style="color:#78716c;font-size:12px;">User name</div>'
                f'<div style="font-weight:bold;margin-bottom:10px;">{mt.esc(username)}</div>'
                '<div style="color:#78716c;font-size:12px;">Temporary password</div>'
                f'<div style="font-family:Consolas,monospace;font-size:16px;font-weight:bold;letter-spacing:.5px;">{mt.esc(password)}</div>'
            )
            + "</div>"
            + (mt.button("Sign in to the portal", portal_url) if portal_url else "")
            + (mt.p(f"<b>Your access:</b> {mt.esc(access_line)}", 10) if access_line else "")
            + mt.p("For your security you will be asked to choose your own password the first time you sign in.", 10)
        )
        return mt.wrap("HR AI Agents · Demo Portal", "Your access is approved", body, mt.AUTO_FOOTER)

    @staticmethod
    def _waiting_mail(name: str, email: str, phone: str, country: str, portal_url: str, outside: bool = False) -> str:
        body = (
            '<p style="margin:0 0 16px;">Someone has asked for access to the HR AI Agents portal.</p>'
            + (mt.p("Note: this e-mail address is from outside automationedge.com and valuedx.com.") if outside else "")
            + mt.details([("Name", name), ("E-mail", email), ("Phone", phone), ("Country", country)])
            + (mt.button("Review request", f"{portal_url}/admin") if portal_url else "")
            + mt.p("Open the Admin page, choose the Access requests tab, then approve or reject it.", 6)
        )
        return mt.wrap("Action needed", "New access request", body, mt.AUTO_FOOTER)

    @staticmethod
    def _rejected_mail(full_name: str) -> str:
        body = (
            f'<p style="margin:0;">Hello <b>{mt.esc(full_name)}</b>,</p>'
            + mt.p("Thank you for your interest in the HR AI Agents portal. We are unable to approve your access request at this time.")
            + mt.p("If you think this is a mistake, or you would like to apply again, please contact your AutomationEdge representative.")
        )
        return mt.wrap("HR AI Agents · Demo Portal", "Update on your request", body, mt.AUTO_FOOTER, color=mt.GREY)
