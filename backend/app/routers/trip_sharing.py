from fastapi import APIRouter, Depends, Path

from app.routers.passenger_requests import require_verified_passenger
from app.schemas.trip_sharing import TripSharingResponse
from app.services.trip_sharing import retrieve_trip_sharing_details


router = APIRouter(
    prefix="/passenger/trips",
    tags=["Trip Sharing"],
)


@router.get(
    "/{listing_id}/share",
    response_model=TripSharingResponse,
)
def get_trip_sharing_details(
    listing_id: int = Path(gt=0),
    passenger_id: int = Depends(require_verified_passenger),
):
    return retrieve_trip_sharing_details(listing_id, passenger_id)
