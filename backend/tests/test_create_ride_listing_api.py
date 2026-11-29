from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.database import driver_listing_db
from app.routers.driver_listing import (
    require_verified_student,
    require_driver_identity
)

from app.database.passenger_identity_db import (
    get_or_create_passenger_id
)

from app.services.firebase_auth import (
    VerifiedStudentIdentity,
    get_verified_student_identity
)

@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(
        driver_listing_db,
        "DATABASE_PATH",
        tmp_path / "test_rides.db"
    )

    driver_listing_db.initialize_driver_listing_table()

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


def valid_listing():
    return {
        "driver_id": 1,
        "start_area": "FAST Islamabad",
        "destination_area": "F-10",
        "departure_time": (
            datetime.now(timezone.utc)
            + timedelta(hours=2)
        ).isoformat(),
        "available_seats": 3,
        "vehicle_details": "Honda Civic",
        "fare": 250
    }


def test_verified_driver_creates_listing(client):
    app.dependency_overrides[require_verified_student] = lambda: True
    app.dependency_overrides[require_driver_identity] = lambda: 1

    response = client.post(
        "/ride-listings",
        json=valid_listing()
    )

    assert response.status_code == 201

    data = response.json()

    assert data["id"] > 0
    assert data["driver_id"] == 1

    saved = driver_listing_db.get_ride_listing(data["id"])

    assert saved is not None
    assert saved["driver_id"] == 1


def test_invalid_listing_is_rejected(client):
    app.dependency_overrides[require_verified_student] = lambda: True
    app.dependency_overrides[require_driver_identity] = lambda: 1

    listing = valid_listing()
    listing["start_area"] = " "

    response = client.post(
        "/ride-listings",
        json=listing
    )

    assert response.status_code == 400


def test_missing_bearer_token_blocks_creation(client):
    response = client.post(
        "/ride-listings",
        json=valid_listing()
    )

    assert response.status_code == 401


def test_unverified_driver_cannot_create_listing(client):
    app.dependency_overrides[require_verified_student] = lambda: False
    app.dependency_overrides[require_driver_identity] = lambda: 1

    response = client.post(
        "/ride-listings",
        json=valid_listing()
    )

    assert response.status_code == 400

    assert response.json()["detail"] == (
        "Only verified FAST students can offer rides."
    )

    with driver_listing_db.get_connection() as connection:
        count = connection.execute(
            "SELECT COUNT(*) FROM ride_listings"
        ).fetchone()[0]

    assert count == 0


def test_driver_cannot_create_ride_for_another_driver(client):
    app.dependency_overrides[require_verified_student] = lambda: True
    app.dependency_overrides[require_driver_identity] = lambda: 2

    response = client.post(
        "/ride-listings",
        json=valid_listing()
    )

    assert response.status_code == 403

    assert response.json()["detail"] == (
        "You cannot create a ride for another driver."
    )

    with driver_listing_db.get_connection() as connection:
        count = connection.execute(
            "SELECT COUNT(*) FROM ride_listings"
        ).fetchone()[0]

    assert count == 0


def test_missing_driver_identity_blocks_creation(client):
    app.dependency_overrides[require_verified_student] = lambda: True

    response = client.post(
        "/ride-listings",
        json=valid_listing()
    )

    assert response.status_code == 401

    with driver_listing_db.get_connection() as connection:
        count = connection.execute(
            "SELECT COUNT(*) FROM ride_listings"
        ).fetchone()[0]

    assert count == 0

def test_firebase_driver_can_create_listing(client):
    uid = "test-firebase-driver"

    app.dependency_overrides[get_verified_student_identity] = (
        lambda: VerifiedStudentIdentity(firebase_uid=uid)
    )

    driver_id = get_or_create_passenger_id(uid)

    listing = valid_listing()
    listing["driver_id"] = driver_id

    response = client.post(
        "/ride-listings",
        json=listing
    )

    assert response.status_code == 201
    assert response.json()["driver_id"] == driver_id

    saved = driver_listing_db.get_ride_listing(
        response.json()["id"]
    )

    assert saved["driver_id"] == driver_id

def test_firebase_driver_cannot_impersonate(client):
    uid = "test-authenticated-driver"

    app.dependency_overrides[get_verified_student_identity] = (
        lambda: VerifiedStudentIdentity(firebase_uid=uid)
    )

    other_driver_id = get_or_create_passenger_id(
        "test-other-driver"
    )

    listing = valid_listing()
    listing["driver_id"] = other_driver_id

    response = client.post(
        "/ride-listings",
        json=listing
    )

    assert response.status_code == 403

    with driver_listing_db.get_connection() as connection:
        count = connection.execute(
            "SELECT COUNT(*) FROM ride_listings"
        ).fetchone()[0]

    assert count == 0

def test_firebase_driver_identity_is_persistent(client):
    uid = "test-persistent-driver"

    first_id = get_or_create_passenger_id(uid)
    second_id = get_or_create_passenger_id(uid)

    assert first_id > 0
    assert first_id == second_id

def test_firebase_driver_creates_listing_without_driver_id(client):
    uid = "test-automatic-driver-identity"

    app.dependency_overrides[get_verified_student_identity] = (
        lambda: VerifiedStudentIdentity(firebase_uid=uid)
    )

    listing = valid_listing()
    listing.pop("driver_id")

    response = client.post(
        "/ride-listings",
        json=listing
    )

    assert response.status_code == 201

    data = response.json()
    expected_driver_id = get_or_create_passenger_id(uid)

    assert data["driver_id"] == expected_driver_id
    assert data["status"] == "active"

    saved = driver_listing_db.get_ride_listing(data["id"])

    assert saved is not None
    assert saved["driver_id"] == expected_driver_id
    assert saved["status"] == "active"