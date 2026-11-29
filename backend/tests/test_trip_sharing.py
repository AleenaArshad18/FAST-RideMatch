from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.database import (
    driver_listing_db,
    passenger_request_db,
    payment_db,
)
from app.main import app
from app.routers.passenger_requests import require_verified_passenger
from app.schemas.ride_listing import RideListingCreate


@pytest.fixture
def client(tmp_path, monkeypatch):
    database_path = tmp_path / "test_trip_sharing.db"
    for database_module in (
        driver_listing_db,
        passenger_request_db,
        payment_db,
    ):
        monkeypatch.setattr(
            database_module,
            "DATABASE_PATH",
            database_path,
        )

    previous_overrides = app.dependency_overrides.copy()
    app.dependency_overrides.clear()
    app.dependency_overrides[require_verified_passenger] = lambda: 2

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(previous_overrides)


def create_ride():
    return driver_listing_db.save_ride_listing(
        RideListingCreate(
            driver_id=1,
            start_area="FAST Islamabad",
            destination_area="F-10",
            departure_time=(
                datetime.now(timezone.utc) + timedelta(hours=2)
            ),
            available_seats=2,
            vehicle_details="Private vehicle details",
            fare=250,
        )
    )


def create_accepted_request(listing_id, passenger_id=2):
    request_id = passenger_request_db.save_passenger_request(
        listing_id=listing_id,
        driver_id=1,
        passenger_id=passenger_id,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    passenger_request_db.process_request_decision(
        driver_id=1,
        request_id=request_id,
        decision="accept",
    )


def test_authorized_passenger_gets_minimal_stored_trip_details(client):
    listing_id = create_ride()
    create_accepted_request(listing_id)

    response = client.get(
        f"/passenger/trips/{listing_id}/share"
    )

    assert response.status_code == 200
    details = response.json()
    assert details["listing_id"] == listing_id
    assert details["start_area"] == "FAST Islamabad"
    assert details["destination_area"] == "F-10"
    assert details["ride_status"] == "active"
    assert details["booking_status"] == "accepted"
    assert datetime.fromisoformat(
        details["departure_time"].replace("Z", "+00:00")
    ).tzinfo is not None
    assert "driver_id" not in details
    assert "passenger_id" not in details
    assert "vehicle_details" not in details
    assert "fare" not in details


def test_trip_share_status_uses_current_ride_lifecycle(client):
    listing_id = create_ride()
    create_accepted_request(listing_id)
    with driver_listing_db.get_connection() as connection:
        connection.execute(
            "UPDATE ride_listings SET status = 'completed' WHERE id = ?",
            (listing_id,),
        )
        connection.commit()

    response = client.get(
        f"/passenger/trips/{listing_id}/share"
    )

    assert response.status_code == 200
    assert response.json()["ride_status"] == "completed"


@pytest.mark.parametrize(
    "passenger_id,request_status",
    [
        (2, "pending"),
        (3, "accepted"),
    ],
)
def test_unaccepted_or_another_passengers_request_is_forbidden(
    client,
    passenger_id,
    request_status,
):
    listing_id = create_ride()
    request_id = passenger_request_db.save_passenger_request(
        listing_id=listing_id,
        driver_id=1,
        passenger_id=passenger_id,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    if request_status == "accepted":
        passenger_request_db.process_request_decision(
            driver_id=1,
            request_id=request_id,
            decision="accept",
        )

    response = client.get(
        f"/passenger/trips/{listing_id}/share"
    )

    assert response.status_code == 403


def test_missing_ride_is_not_found(client):
    response = client.get("/passenger/trips/999/share")

    assert response.status_code == 404


@pytest.mark.parametrize("listing_id", ["0", "not-a-number"])
def test_invalid_ride_id_is_rejected(client, listing_id):
    response = client.get(
        f"/passenger/trips/{listing_id}/share"
    )

    assert response.status_code == 422


def test_missing_authentication_is_unauthorized(client):
    app.dependency_overrides.pop(require_verified_passenger)

    response = client.get("/passenger/trips/1/share")

    assert response.status_code == 401
