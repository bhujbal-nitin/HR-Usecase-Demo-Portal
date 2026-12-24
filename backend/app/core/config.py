"""Application settings, loaded once from environment variables / the ``.env`` file."""

from functools import lru_cache
import os
from pathlib import Path

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # HR_ENV_FILE lets a run (e.g. UI testing) point at a different, credential-free env file.
        env_file=os.environ.get("HR_ENV_FILE") or BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # --- Application ----------------------------------------------------
    app_name: str = "HR Demo Portal - Onboarding API"
    app_env: str = "development"
    host: str = "127.0.0.1"
    port: int = 8080
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    verify_ssl: bool = True

    # --- Storage --------------------------------------------------------
    data_dir: Path = BACKEND_DIR / "data"
    offers_dir: Path = BACKEND_DIR / "generated_offers"
    max_upload_bytes: int = 10 * 1024 * 1024
    hr_documents_dir: Path = BACKEND_DIR / "hr_documents"  # the ready-made letters (address proof, bank account opening) you place there

    # --- Login (users live in a PostgreSQL database) ---------------------
    # With AUTH_ENABLED=false (the default) the portal opens without a login, as before.
    auth_enabled: bool = False
    auth_secret_key: SecretStr = SecretStr("")  # signs the session cookie; set a long random value so sessions survive a restart
    auth_session_hours: int = 12
    auth_cookie_secure: bool = False  # true only when every visitor reaches the portal over https
    pg_host: str = "127.0.0.1"
    pg_port: int = 5432
    pg_database: str = ""
    pg_user: str = ""
    pg_password: SecretStr = SecretStr("")
    pg_schema: str = ""  # empty = the database's default schema; tests use a throw-away one
    # Who is e-mailed when someone asks for access on the login page (comma-separated; empty = nobody), and the portal's public address for the link in that e-mail.
    access_approver_emails: str = ""
    # Requests from any e-mail domain other than automationedge.com / valuedx.com go to these people instead (To and Bcc, comma-separated).
    other_domain_to_emails: str = ""
    other_domain_bcc_emails: str = ""
    portal_url: str = ""  # e.g. https://s1.automationedge.com/hr

    # --- Where the records are kept ---------------------------------------
    # "json" = the files in DATA_DIR (the original behaviour). "postgres" = the PG_* database above; the files are
    # copied into it once, on first start, and then left untouched as a backup.
    storage_backend: str = "json"

    # --- ServiceNow -----------------------------------------------------
    sn_instance_url: str = ""
    sn_username: str = ""
    sn_password: SecretStr = SecretStr("")
    sn_catalog_item_sys_id: str = ""

    # --- AutomationEdge T4 ----------------------------------------------
    ae_server_url: str = "https://t4.automationedge.com/aeengine"
    ae_org_code: str = ""
    ae_username: str = ""
    ae_password: SecretStr = SecretStr("")
    ae_user_id: str = ""
    ae_source: str = "AutomationEdge HelpDesk"
    ae_workflow_get_emp_details: str = "HR Demo Get Employee Details"
    ae_workflow_management_approval: str = "HR Demo Management Approval"
    ae_workflow_create_ad_account: str = "HR Demo AD user creation and Assign role"
    ae_workflow_o365_user_creation: str = "HR Demo O365 User Creation"
    ae_workflow_add_emp_orangehrm: str = "HR Demo Add emp OrangeHRM"
    ae_workflow_create_laptop_request: str = "HR Demo Create Laptop Request"
    ae_workflow_document_verification: str = "HR Demo Document Verification"
    # Offboarding workflows (each must reach 'Complete' before the next step starts)
    ae_workflow_get_exit_details: str = "HR Demo Get Exit Details"
    ae_workflow_exit_management_approval: str = "HR Demo Exit Management Approval"
    ae_workflow_ad_user_disable: str = "HR Demo AD user disable"
    ae_workflow_o365_user_offboarding: str = "HR Demo O365 User Offboarding"
    ae_workflow_terminate_emp_orangehrm: str = "HR Demo Terminate emp OrangeHRM"
    ae_workflow_asset_return_request: str = "HR Demo Asset Return Request"
    ae_workflow_exit_clearance: str = "HR Demo Exit Clearance"
    ae_workflow_send_mail_offboarding: str = "HR Demo Send mail Offboarding"
    # Leave & attendance workflows (showcase runs: no inputs, nothing returned; the portal's backend does the real work)
    ae_workflow_leave_balance: str = "HR Demo Get Leave Balance"
    ae_workflow_leave_check: str = "HR Demo Check Leave Request"
    ae_workflow_assign_leave: str = "HR Demo Assign Leave OrangeHRM"
    ae_workflow_attendance_records: str = "HR Demo Get Attendance Records"
    ae_workflow_punch_in: str = "HR Demo Add Punch In OrangeHRM"
    ae_workflow_punch_out: str = "HR Demo Punch Out OrangeHRM"
    # Reimbursement & benefits workflows (showcase runs, each after its own step; the chat goes on once it is Complete)
    ae_workflow_read_bill: str = "HR Demo Read Bill"
    ae_workflow_check_reimbursement_policy: str = "HR Demo Check Reimbursement Policy"
    ae_workflow_submit_expense_claim: str = "HR Demo Submit Expense Claim"
    ae_workflow_create_claim: str = "HR Demo Create Claim OrangeHRM"
    # HR policy & documents workflows (showcase runs, each after its own step; the chat goes on once it is Complete)
    ae_workflow_search_policy: str = "HR Demo Search Policy"
    ae_workflow_get_policy: str = "HR Demo Get Policy Document"
    ae_workflow_ask_policy: str = "HR Demo Ask Policy Question"
    ae_workflow_address_proof_letter: str = "HR Demo Generate Address Proof Letter"
    ae_workflow_bank_account_letter: str = "HR Demo Generate Bank Account Opening Letter"
    # Payroll & salary workflows (showcase runs, each BEFORE the document it stands for; the chat goes on once it is Complete)
    ae_workflow_fetch_salary: str = "HR Demo Fetch Salary Details"
    ae_workflow_generate_payslip: str = "HR Demo Generate Payslip"
    ae_workflow_generate_ctc: str = "HR Demo Generate CTC Statement"
    ae_workflow_generate_form16: str = "HR Demo Generate Form 16"
    # How long to wait for ONE workflow to reach 'Complete' before treating it as failed.
    ae_workflow_timeout_seconds: int = 180

    # --- Microsoft 365 --------------------------------------------------
    o365_tenant_id: str = ""
    o365_client_id: str = ""
    o365_client_secret: SecretStr = SecretStr("")
    o365_default_domain: str = ""
    o365_refresh_token: SecretStr = SecretStr("")

    # --- HRMS (the portal's built-in HR system, served under /api/hrms) ----------
    # The demos always use it. HRMS_BASE_URL is only needed when the portal reaches itself at another address than
    # http://127.0.0.1:<PORT>/api/hrms. HRMS_UI_URL (empty = {base}/web/index.php) is where the links shown in the demos open.
    hrms_enabled: bool = True
    hrms_base_url: str = ""
    hrms_ui_url: str = ""
    hrms_admin_username: str = "Admin"
    hrms_admin_password: SecretStr = SecretStr("admin123")
    hrms_session_hours: int = 12

    # --- Outbound mail --------------------------------------------------
    smtp_server: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: SecretStr = SecretStr("")
    smtp_sender_name: str = "HR Onboarding"
    hr_notification_recipient: str = ""

    # --- Letter branding (the relieving letter) -------------------------
    company_name: str = "AutomationEdge HR suite"
    company_address: str = "100 Innovation Way, Suite 500, San Francisco, CA 94105"
    offer_signatory_name: str = "Elena Vance"
    offer_signatory_title: str = "Global Head of Talent Acquisition"

    # --- Knowledge base (HR policy questions) -----------------------------
    km_base_url: str = "https://ac2.automationedge.com/km/api"
    km_project_id: str = ""
    km_project_secret: SecretStr = SecretStr("")
    km_timeout_seconds: int = 60

    # --- Google Gemini on Vertex AI (reads uploaded documents and bills) -----------
    # Uses a Google Cloud service account. Leave the file missing to switch the check off; uploaded documents are then only attached.
    google_credentials_file: Path = BACKEND_DIR / "credentials" / "service-account.json"
    google_project_id: str = ""  # empty = the project_id inside the service-account file
    google_location: str = "us-central1"
    gemini_model: str = "gemini-2.5-flash"
    gemini_timeout_seconds: int = 90
    # How alike two names must be (0-1) to count as the same person; handles case, punctuation and a missing middle name.
    document_name_match_threshold: float = 0.85

    # --- Background jobs ------------------------------------------------
    approval_poller_enabled: bool = True
    approval_poll_interval_seconds: int = 25
    task_queue_workers: int = 3

    # --- Agent demo pacing (read by the front end via GET /api/demo-config) ------
    # STEP_SCALE multiplies how long each step / typing animation takes (1 = default, 2 = twice as slow).
    # MESSAGE_GAP_MS is the pause after each chat message; PHASE_GAP_MS the pause between phases.
    demo_simulated_step_scale: float = 1.5
    demo_simulated_message_gap_ms: int = 800
    demo_simulated_phase_gap_ms: int = 1500
    # How long the simulated HR approval waits before approving itself (the viewer can click Approve earlier).
    demo_simulated_approval_wait_ms: int = 8000
    demo_live_step_scale: float = 1.5
    demo_live_message_gap_ms: int = 800
    demo_live_phase_gap_ms: int = 1500

    # --- Leave & attendance ---------------------------------------------------
    # The time zone sent with punches added in HRMS (it must be one HRMS knows, with its UTC offset in hours).
    orangehrm_timezone_name: str = "Asia/Kolkata"
    orangehrm_timezone_offset: float = 5.5

    # --- Offboarding ----------------------------------------------------------
    offboarding_notice_period_days: int = 30
    # Share of the monthly gross that is "basic"; leave is encashed at the basic daily rate.
    offboarding_basic_share: float = 0.5

    @field_validator("google_credentials_file")
    @classmethod
    def _key_file_relative_to_backend(cls, value: Path) -> Path:
        return value if value.is_absolute() else BACKEND_DIR / value

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def offboardings_file(self) -> Path:
        return self.data_dir / "offboardings.json"

    @property
    def leave_requests_file(self) -> Path:
        return self.data_dir / "leave_requests.json"

    @property
    def reimbursement_claims_file(self) -> Path:
        return self.data_dir / "reimbursement_claims.json"

    @property
    def hrms_file(self) -> Path:
        return self.data_dir / "hrms.json"

    @property
    def preonboarding_file(self) -> Path:
        return self.data_dir / "preonboarding.json"

    @property
    def preonboarding_dir(self) -> Path:
        """The documents and offer letters of the pre-onboarding candidates, one folder each."""
        return self.data_dir / "preonboarding"

    @property
    def employees_file(self) -> Path:
        return self.data_dir / "employees.json"

    @property
    def uploads_dir(self) -> Path:
        return self.data_dir / "uploads"


@lru_cache
def get_settings() -> Settings:
    return Settings()
