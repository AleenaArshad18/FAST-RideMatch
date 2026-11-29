from fastapi import APIRouter, Depends, status

from app.schemas.safety import SafetySection, EmergencyContact
from app.schemas.safety_reports import (
    SafetyReportCreate,
    SafetyReportResponse
)

from app.services.safety import (
    get_safety_guidance,
    get_emergency_contacts
)

from app.database.safety_report_db import (
    submit_safety_report,
    get_safety_reports
)

from app.routers.passenger_requests import require_verified_passenger
from app.routers.driver_requests import require_verified_driver


router = APIRouter(
    prefix="/api/safety",
    tags=["Safety"]
)


@router.get("/guidance", response_model=dict[str, SafetySection])
def safety_guidance():
    return get_safety_guidance()


@router.get(
    "/emergency-contacts",
    response_model=list[EmergencyContact]
)
def emergency_contacts():
    return get_emergency_contacts()


@router.post(
    "/reports/passenger",
    response_model=SafetyReportResponse,
    status_code=status.HTTP_201_CREATED
)
def create_passenger_safety_report(
    report: SafetyReportCreate,
    passenger_id: int = Depends(require_verified_passenger)
):
    return submit_safety_report(
        "passenger",
        passenger_id,
        report.category,
        report.description,
        report.listing_id
    )


@router.get(
    "/reports/passenger",
    response_model=list[SafetyReportResponse]
)
def passenger_safety_report_history(
    passenger_id: int = Depends(require_verified_passenger)
):
    return get_safety_reports("passenger", passenger_id)


@router.post(
    "/reports/driver",
    response_model=SafetyReportResponse,
    status_code=status.HTTP_201_CREATED
)
def create_driver_safety_report(
    report: SafetyReportCreate,
    driver_id: int = Depends(require_verified_driver)
):
    return submit_safety_report(
        "driver",
        driver_id,
        report.category,
        report.description,
        report.listing_id
    )


@router.get(
    "/reports/driver",
    response_model=list[SafetyReportResponse]
)
def driver_safety_report_history(
    driver_id: int = Depends(require_verified_driver)
):
    return get_safety_reports("driver", driver_id)