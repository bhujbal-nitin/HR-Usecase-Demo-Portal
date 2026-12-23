from types import SimpleNamespace as NS

from app.services.target_systems import TargetSystemsService


def _status(value):
    return NS(value=value)


def _step(key, status, **details):
    return NS(key=key, status=_status(status), message="", finished_at=None, details=details)


class Onboarding:
    def list_employees(self):
        sn = NS(req_number="REQ1", ritm_number="RITM1", req_url="u", ritm_url="u2", approval_status="Approved", stage="Done", attached_documents=[])
        return [NS(id="E1", full_name="Asha Rao", email="asha@x.com", department="IT", job_title="Dev", manager="M", hardware="Laptop",
                   submitted_at=None, service_now=sn, laptop=None, pipeline=[_step("active_directory", "success")])]


class Pre:
    def list_candidates(self):
        return []


class Off:
    def list_offboardings(self):
        return [NS(employee_id="E1", full_name="Asha Rao", department="IT", job_title="Dev", status=_status("Done"), submitted_at=None,
                   intake=[], pipeline=[_step("ad_disable", "success")])]


def test_tickets_come_from_onboarding_records():
    rows = TargetSystemsService(Onboarding(), Pre(), Off()).servicenow_tickets()
    assert [r["number"] for r in rows] == ["REQ1", "RITM1"]


def test_offboarded_account_shows_as_disabled():
    rows = TargetSystemsService(Onboarding(), Pre(), Off()).ad_accounts()
    assert rows[0]["state"] == "Disabled"


def test_o365_account_blocked_after_offboarding():
    class O(Onboarding):
        def list_employees(self):
            e = super().list_employees()[0]
            e.pipeline = [_step("office365", "success", userPrincipalName="asha@x.com")]
            return [e]

    class F(Off):
        def list_offboardings(self):
            o = super().list_offboardings()[0]
            o.work_email = "asha@x.com"
            o.pipeline = [_step("o365_block", "success")]
            return [o]

    assert TargetSystemsService(O(), Pre(), F()).o365_accounts()[0]["state"] == "Disabled"
