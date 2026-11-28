from fastapi import APIRouter, Depends, Path, Response

from app.routers.passenger_requests import require_verified_passenger
from app.schemas.passenger_favorites import FavoriteRideResponse
from app.services.passenger_favorites import (
    add_passenger_favorite,
    remove_passenger_favorite,
    retrieve_passenger_favorites
)


router = APIRouter(
    prefix="/passenger/favorites",
    tags=["Passenger Favorites"]
)


@router.get(
    "",
    response_model=list[FavoriteRideResponse]
)
def list_passenger_favorites(
    passenger_id: int = Depends(require_verified_passenger)
):
    return retrieve_passenger_favorites(passenger_id)


@router.put(
    "/{listing_id}",
    response_model=FavoriteRideResponse
)
def create_passenger_favorite(
    listing_id: int = Path(gt=0),
    passenger_id: int = Depends(require_verified_passenger)
):
    return add_passenger_favorite(passenger_id, listing_id)


@router.delete(
    "/{listing_id}",
    status_code=204
)
def delete_passenger_favorite_route(
    listing_id: int = Path(gt=0),
    passenger_id: int = Depends(require_verified_passenger)
):
    remove_passenger_favorite(passenger_id, listing_id)
    return Response(status_code=204)
