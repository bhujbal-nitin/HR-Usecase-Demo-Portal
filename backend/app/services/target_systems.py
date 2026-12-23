"""What the demos have already done in two target systems, shown by the portal's built-in look-alike pages.

Nothing here talks to ServiceNow or Active Directory: the pages are drawn from the records the demos keep (onboarding, pre-onboarding
and offboarding), so they show exactly what those demos recorded.
"""

from datetime import datetime
from typing import Any


def _iso(value: Any) -> str | None:
    return value.isoformat() if isinstance(value, datetime) else (str(value) if value else None)


def _step(steps: list, key: str):
    return next((s for s in steps if s.key == key), None)


def _ok(step) -> bool:
    return bool(step) and step.status.value == "success"


class TargetSystemsService:
    def __init__(self, onboarding, preonboarding, offboarding):
        self._onboarding, self._pre, self._off = onboarding, preonboarding, offboarding

    # ------------------------------------------------------------------ ServiceNow
    def servicenow_tickets(self) -> list[dict]:
        rows: list[dict] = []

        for e in self._onboarding.list_employees():
            sn = e.service_now
            if sn.req_number:
                rows.append(self._ticket(
                    sn.req_number, "Request", f"Onboarding of {e.full_name}", e.full_name, f"{e.department}, {e.job_title}",
                    sn.approval_status or "Pending", sn.stage, e.submitted_at, sn.req_url, "Onboarding",
                    [f"Documents attached: {', '.join(sn.attached_documents)}" if sn.attached_documents else "No documents attached yet"],
                ))
            if sn.ritm_number:
                rows.append(self._ticket(
                    sn.ritm_number, "Requested item", f"Employee onboarding for {e.full_name}", e.full_name, f"{e.department}, {e.job_title}",
                    sn.approval_status or "Pending", sn.stage, e.submitted_at, sn.ritm_url, "Onboarding", [],
                ))
            laptop = _step(e.pipeline, "laptop")
            if laptop and laptop.details.get("ticket") or (e.laptop and getattr(e.laptop, "ticket_number", None)):
                number = (e.laptop.ticket_number if e.laptop else None) or laptop.details.get("ticket")
                rows.append(self._ticket(
                    number, "Incident", f"Laptop for {e.full_name}: {e.hardware}", e.full_name, e.department,
                    "Resolved" if _ok(laptop) else "New", "Hardware", laptop.finished_at if laptop else e.submitted_at,
                    e.laptop.ticket_url if e.laptop else None, "Onboarding", [laptop.message or ""] if laptop else [],
                ))

        for c in self._pre.list_candidates():
            sn = c.service_now
            if sn.req_number:
                closed = c.status.value in {"Completed", "Rejected"}
                rows.append(self._ticket(
                    sn.req_number, "Request", f"Pre-onboarding of {c.full_name}", c.full_name, f"{c.department}, {c.designation}",
                    "Closed" if closed else "In progress", c.status.value, c.created_at, sn.req_url, "Pre-Onboarding",
                    [f"Candidate status: {c.status.value}"],
                ))

        for o in self._off.list_offboardings():
            for key, kind, text in (
                ("servicenow_ticket", "Incident", f"Employee offboarding: {o.full_name} ({o.employee_id})"),
                ("asset_return", "Incident", f"Return of assets: {o.full_name}"),
                ("clearances", "Incident", f"No-dues clearance: {o.full_name}"),
            ):
                step = _step(o.intake, key) or _step(o.pipeline, key)
                number = step.details.get("ticket") if step else None
                if number:
                    done = _ok(_step(o.pipeline, "servicenow_close")) if key == "servicenow_ticket" else _ok(step)
                    rows.append(self._ticket(
                        number, kind, text, o.full_name, f"{o.department}, {o.job_title}", "Resolved" if done else "In progress",
                        o.status.value, step.finished_at or o.submitted_at, step.details.get("url"), "Offboarding",
                        [step.message or ""] + ([f"Clearance from: {', '.join(step.details['departments'])}"] if step.details.get("departments") else []),
                    ))
        rows.sort(key=lambda r: r["opened"] or "", reverse=True)
        return rows

    @staticmethod
    def _ticket(number, kind, summary, caller, detail, state, stage, opened, url, source, notes) -> dict:
        return {
            "number": number, "type": kind, "summary": summary, "caller": caller, "detail": detail, "state": state,
            "stage": stage, "opened": _iso(opened), "url": url, "source": source, "notes": [n for n in notes if n],
        }

    # ------------------------------------------------------------------ Active Directory
    def ad_accounts(self) -> list[dict]:
        disabled = {}
        for o in self._off.list_offboardings():
            if _ok(_step(o.pipeline, "ad_disable")):
                disabled[o.employee_id] = _step(o.pipeline, "ad_disable").finished_at
        rows = []
        for e in self._onboarding.list_employees():
            step = _step(e.pipeline, "active_directory")
            if step is None:
                continue
            if e.id in disabled:
                state, when = "Disabled", disabled[e.id]
            elif _ok(step):
                state, when = "Enabled", step.finished_at
            elif step.status.value == "failed":
                state, when = "Failed", step.finished_at
            elif step.status.value == "skipped":
                state, when = "Skipped", step.finished_at
            else:
                state, when = "Waiting", None
            rows.append({
                "id": e.id, "name": e.full_name, "logon": e.email, "department": e.department, "title": e.job_title,
                "manager": e.manager, "state": state, "when": _iso(when), "message": step.message or "",
                "createdOn": _iso(step.finished_at) if _ok(step) else None, "disabledOn": _iso(disabled.get(e.id)),
            })
        rows.sort(key=lambda r: r["createdOn"] or "", reverse=True)
        return rows

    # ------------------------------------------------------------------ Office 365
    def o365_accounts(self) -> list[dict]:
        blocked = {}
        for o in self._off.list_offboardings():
            step = _step(o.pipeline, "o365_block")
            if _ok(step):
                blocked[(o.work_email or "").lower()] = step.finished_at
        rows = []
        for e in self._onboarding.list_employees():
            step = _step(e.pipeline, "office365")
            if step is None:
                continue
            upn = (step.details or {}).get("userPrincipalName") or e.email
            workflow = next(iter((step.details or {}).get("workflows") or []), {})
            if upn.lower() in blocked:
                state, off = "Disabled", blocked[upn.lower()]
            elif _ok(step):
                state, off = "Enabled", None
            elif step.status.value == "failed":
                state, off = "Failed", None
            elif step.status.value == "skipped":
                state, off = "Skipped", None
            else:
                state, off = "Waiting", None
            rows.append({
                "id": e.id, "name": e.full_name, "upn": upn, "department": e.department, "title": e.job_title,
                "state": state, "message": step.message or "", "createdOn": _iso(step.finished_at) if _ok(step) else None,
                "disabledOn": _iso(off), "requestId": workflow.get("requestId"), "_sort": _iso(e.submitted_at) or "",
            })
        rows.sort(key=lambda r: r["createdOn"] or r["_sort"], reverse=True)
        for r in rows:
            r.pop("_sort")
        return rows
