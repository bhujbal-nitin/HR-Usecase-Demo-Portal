"""Read-only pages for the target systems (ServiceNow tickets and Active Directory accounts) that the demos have recorded."""

from fastapi import APIRouter

from app.api.deps import ContainerDep

router = APIRouter(prefix="/target-systems", tags=["target-systems"])


@router.get("/servicenow")
def servicenow(container: ContainerDep) -> list[dict]:
    return container.target_systems.servicenow_tickets()


@router.get("/active-directory")
def active_directory(container: ContainerDep) -> list[dict]:
    return container.target_systems.ad_accounts()


@router.get("/office365")
def office365(container: ContainerDep) -> list[dict]:
    return container.target_systems.o365_accounts()
