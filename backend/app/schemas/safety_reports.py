from datetime import datetime
from pydantic import BaseModel, Field


class SafetyReportCreate(BaseModel):
    category: str = Field(min_length=3, max_length=100)
    description: str = Field(min_length=10, max_length=2000)
    listing_id: int | None = Field(default=None, gt=0)


class SafetyReportResponse(BaseModel):
    id: int
    reporter_role: str
    category: str
    description: str
    listing_id: int | None
    status: str
    created_at: datetime