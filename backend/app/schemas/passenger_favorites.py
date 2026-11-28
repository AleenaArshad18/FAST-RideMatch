from datetime import datetime

from pydantic import BaseModel, Field


class FavoriteRideResponse(BaseModel):
    id: int = Field(gt=0)
    driver_id: int = Field(gt=0)
    start_area: str
    destination_area: str
    departure_time: datetime
    available_seats: int = Field(ge=0)
    vehicle_details: str
    fare: float = Field(ge=0)
    status: str
    favorited_at: datetime
