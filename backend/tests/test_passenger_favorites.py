from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.database import driver_listing_db
from app.database import passenger_favorites_db
from app.main import app
from app.routers.driver_listing import require_verified_student
from app.routers.passenger_requests import require_verified_passenger
from app.schemas.ride_listing import RideListingCreate


@pytest.fixture
def client(tmp_path, monkeypatch):
    database_path = tmp_path / "test_passenger_favorites.db"
    monkeypatch.setattr(
        driver_listing_db,
        "DATABASE_PATH",
        database_path
    )
    monkeypatch.setattr(
        passenger_favorites_db,
        "DATABASE_PATH",
        database_path
    )

    driver_listing_db.initialize_driver_listing_table()
    passenger_favorites_db.initialize_passenger_favorites_table()

    previous_overrides = app.dependency_overrides.copy()
    app.dependency_overrides[require_verified_passenger] = (
        lambda: 23
    )

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(previous_overrides)


def create_ride(driver_id=7):
    return driver_listing_db.save_ride_listing(
        RideListingCreate(
            driver_id=driver_id,
            start_area="FAST Islamabad",
            destination_area="F-10",
            departure_time=(
                datetime.now(timezone.utc)
                + timedelta(hours=2)
            ),
            available_seats=2,
            vehicle_details="Honda Civic",
            fare=250
        )
    )


def test_favorite_can_be_added_and_returned(client):
    listing_id = create_ride()

    response = client.put(
        f"/passenger/favorites/{listing_id}"
    )

    assert response.status_code == 200
    assert response.json()["id"] == listing_id
    assert response.json()["driver_id"] == 7
    assert response.json()["status"] == "active"
    assert response.json()["favorited_at"]

    favorites = client.get("/passenger/favorites")

    assert favorites.status_code == 200
    assert len(favorites.json()) == 1
    assert favorites.json()[0]["id"] == listing_id


def test_adding_same_favorite_is_idempotent(client):
    listing_id = create_ride()

    first = client.put(f"/passenger/favorites/{listing_id}")
    second = client.put(f"/passenger/favorites/{listing_id}")

    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json()["favorited_at"] == second.json()["favorited_at"]
    assert len(client.get("/passenger/favorites").json()) == 1


def test_favorite_is_scoped_to_verified_passenger(client):
    listing_id = create_ride()
    client.put(f"/passenger/favorites/{listing_id}")

    previous_overrides = app.dependency_overrides.copy()
    app.dependency_overrides[require_verified_passenger] = (
        lambda: 24
    )
    try:
        response = client.get("/passenger/favorites")
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(previous_overrides)

    assert response.status_code == 200
    assert response.json() == []


def test_nonexistent_ride_cannot_be_favorited(client):
    response = client.put("/passenger/favorites/999")

    assert response.status_code == 404


def test_favorite_can_be_removed(client):
    listing_id = create_ride()
    client.put(f"/passenger/favorites/{listing_id}")

    response = client.delete(
        f"/passenger/favorites/{listing_id}"
    )

    assert response.status_code == 204
    assert client.get("/passenger/favorites").json() == []


def test_favorites_require_configured_student_verification(client):
    app.dependency_overrides.pop(require_verified_passenger, None)

    response = client.get("/passenger/favorites")

    assert response.status_code == 503
    assert response.json()["detail"] == (
        "Student verification is not configured."
    )


def test_unverified_student_cannot_access_favorites(client):
    app.dependency_overrides.pop(require_verified_passenger, None)
    app.dependency_overrides[require_verified_student] = (
        lambda: False
    )

    response = client.get("/passenger/favorites")

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Only verified FAST students can request rides."
    )
