from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.ride_lifecycle import RideStatus


class TripSharingResponse(BaseModel):
    listing_id: int = Field(gt=0)
    start_area: str
    destination_area: str
    departure_time: datetime
    ride_status: RideStatus
    booking_status: Literal["accepted"]
