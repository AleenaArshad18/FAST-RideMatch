from datetime import datetime, timezone

from fastapi import HTTPException

from app.database.driver_listing_db import get_ride_listing
from app.database.passenger_favorites_db import (
    delete_passenger_favorite,
    get_passenger_favorites,
    save_passenger_favorite
)


def retrieve_passenger_favorites(
    passenger_id: int
) -> list[dict]:
    return get_passenger_favorites(passenger_id)


def add_passenger_favorite(
    passenger_id: int,
    listing_id: int
) -> dict:
    if get_ride_listing(listing_id) is None:
        raise HTTPException(
            status_code=404,
            detail="Ride listing not found."
        )

    favorite = save_passenger_favorite(
        passenger_id=passenger_id,
        listing_id=listing_id,
        created_at=datetime.now(timezone.utc).isoformat()
    )

    if favorite is None:
        raise HTTPException(
            status_code=404,
            detail="Ride listing not found."
        )

    return favorite


def remove_passenger_favorite(
    passenger_id: int,
    listing_id: int
) -> None:
    delete_passenger_favorite(passenger_id, listing_id)
