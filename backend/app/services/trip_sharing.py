from fastapi import HTTPException

from app.database.passenger_request_db import (
    get_trip_sharing_record,
)
from app.schemas.trip_sharing import TripSharingResponse


def retrieve_trip_sharing_details(
    listing_id: int,
    passenger_id: int,
) -> TripSharingResponse:
    trip = get_trip_sharing_record(listing_id, passenger_id)

    if trip is None:
        raise HTTPException(
            status_code=404,
            detail="Ride listing not found.",
        )

    if trip["booking_status"] != "accepted":
        raise HTTPException(
            status_code=403,
            detail="Only passengers with an accepted request can share trip details.",
        )

    return TripSharingResponse.model_validate(trip)
