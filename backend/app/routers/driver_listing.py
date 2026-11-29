
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database.driver_listing_db import (
    get_ride_listing,
    get_all_ride_listings,
    save_ride_listing,
    update_ride_listing
)

from app.database.passenger_identity_db import (
    get_or_create_passenger_id
)

from app.schemas.ride_listing import (
    RideListingCreate,
    RideListingCreateRequest,
    RideListingUpdate,
    RideListingResponse
)

from app.services.driver_listing import validate_driver_listing
from app.services.passenger_discovery import search_and_filter_rides
from app.services.firebase_auth import (
    VerifiedStudentIdentity,
    get_verified_student_identity,
)


router = APIRouter(
    prefix="/ride-listings",
    tags=["Ride Listings"]
)


def require_verified_student(
    _identity: VerifiedStudentIdentity = Depends(
        get_verified_student_identity
    ),
) -> bool:
    return True


def require_driver_identity(
    identity: VerifiedStudentIdentity = Depends(
        get_verified_student_identity
    )
) -> int:
    """
    Resolve the authenticated student's persistent
    internal identity for driver functionality.

    Never obtain the trusted identity from the
    submitted ride listing.
    """
    return get_or_create_passenger_id(
        identity.firebase_uid
    )


@router.post(
    "",
    response_model=RideListingResponse,
    status_code=201
)
def create_ride_listing(
    listing: RideListingCreateRequest,
    is_verified_student: bool = Depends(require_verified_student),
    driver_id: int = Depends(require_driver_identity)
):
    try:
        validate_driver_listing(
            listing,
            is_verified_student=is_verified_student
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error

    # Reject attempts to publish a ride for another driver.
    if (
        listing.driver_id is not None
        and listing.driver_id != driver_id
    ):
        raise HTTPException(
            status_code=403,
            detail="You cannot create a ride for another driver."
        )

    # Assign the trusted driver ID on the backend.
    authenticated_listing = RideListingCreate(
        **listing.model_dump(exclude={"driver_id"}),
        driver_id=driver_id
    )

    listing_id = save_ride_listing(authenticated_listing)

    return {
        **authenticated_listing.model_dump(),
        "id": listing_id,
        "status": "active"
    }


@router.get(
    "",
    response_model=list[RideListingResponse]
)
def browse_ride_listings(
    start_area: str | None = None,
    destination_area: str | None = None,
    departure_date: date | None = None,
    min_fare: float | None = Query(default=None, ge=0),
    max_fare: float | None = Query(default=None, ge=0),
    min_seats: int | None = Query(default=None, ge=1)
):
    """
    Browse and filter available future ride listings.
    """

    if (
        min_fare is not None
        and max_fare is not None
        and min_fare > max_fare
    ):
        raise HTTPException(
            status_code=400,
            detail="Minimum fare cannot exceed maximum fare."
        )

    rides = get_all_ride_listings()

    return search_and_filter_rides(
        rides,
        start_area=start_area,
        destination_area=destination_area,
        departure_date=(
            departure_date.isoformat()
            if departure_date else None
        ),
        min_fare=min_fare,
        max_fare=max_fare,
        min_seats=min_seats
    )


@router.get(
    "/{listing_id}",
    response_model=RideListingResponse
)
def retrieve_ride_listing(listing_id: int):
    listing = get_ride_listing(listing_id)

    if listing is None:
        raise HTTPException(
            status_code=404,
            detail="Ride listing not found."
        )

    return listing


@router.put(
    "/{listing_id}",
    response_model=RideListingResponse
)
def edit_ride_listing(
    listing_id: int,
    listing: RideListingUpdate,
    is_verified_student: bool = Depends(require_verified_student),
    driver_id: int = Depends(require_driver_identity)
):
    if not is_verified_student:
        raise HTTPException(
            status_code=403,
            detail="Only verified FAST students can edit rides."
        )

    existing_listing = get_ride_listing(listing_id)

    if existing_listing is None:
        raise HTTPException(
            status_code=404,
            detail="Ride listing not found."
        )

    if existing_listing["driver_id"] != driver_id:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own ride listings."
        )

    # Prevent editing cancelled or completed rides.
    if existing_listing["status"] != "active":
        raise HTTPException(
            status_code=409,
            detail="Only active rides can be edited."
        )

    try:
        validate_driver_listing(
            listing,
            is_verified_student=is_verified_student
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error

    updated = update_ride_listing(
        listing_id,
        listing
    )

    if not updated:
        current_listing = get_ride_listing(listing_id)

        if current_listing is None:
            raise HTTPException(
                status_code=404,
                detail="Ride listing not found."
            )

        raise HTTPException(
            status_code=409,
            detail="Ride listing could not be updated."
        )

    return get_ride_listing(listing_id)
