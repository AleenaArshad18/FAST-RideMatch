from fastapi import APIRouter, Depends, Path

from app.database.passenger_identity_db import get_or_create_passenger_id
from app.schemas.passenger_requests import (
    PassengerRequestCreate,
    PassengerRequestResponse
)
from app.services.firebase_auth import (
    VerifiedStudentIdentity,
    get_verified_student_identity,
)
from app.services.passenger_requests import (
    retrieve_passenger_request,
    retrieve_passenger_requests,
    submit_passenger_request
)


router = APIRouter(
    prefix="/passenger/requests",
    tags=["Passenger Requests"]
)


def require_passenger_identity(
    identity: VerifiedStudentIdentity = Depends(
        get_verified_student_identity
    )
):
    return get_or_create_passenger_id(
        identity.firebase_uid
    )


def require_verified_passenger(
    passenger_id: int = Depends(require_passenger_identity)
) -> int:
    return passenger_id


@router.post(
    "",
    response_model=PassengerRequestResponse,
    status_code=201
)
def create_passenger_request(
    request: PassengerRequestCreate,
    passenger_id: int = Depends(require_verified_passenger)
):
    return submit_passenger_request(
        listing_id=request.listing_id,
        passenger_id=passenger_id
    )


@router.get(
    "",
    response_model=list[PassengerRequestResponse]
)
def retrieve_passenger_request_history(
    passenger_id: int = Depends(require_verified_passenger)
):
    return retrieve_passenger_requests(passenger_id)


@router.get(
    "/{request_id}",
    response_model=PassengerRequestResponse
)
def retrieve_passenger_request_details(
    request_id: int = Path(gt=0),
    passenger_id: int = Depends(require_verified_passenger)
):
    return retrieve_passenger_request(
        passenger_id,
        request_id
    )
