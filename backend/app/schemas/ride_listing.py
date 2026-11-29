
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class RideListingUpdate(BaseModel):
    start_area: str
    destination_area: str
    departure_time: datetime
    available_seats: int = Field(gt=0)
    vehicle_details: str
    fare: float = Field(ge=0)


class RideListingCreate(RideListingUpdate):
    driver_id: int


class RideListingCreateRequest(RideListingUpdate):
    driver_id: int | None = None


class RideListingResponse(RideListingCreate):
    id: int
    available_seats: int = Field(ge=0)
    status: Literal[
        "active",
        "completed",
        "cancelled"
    ] = "active"
