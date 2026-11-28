import logging
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from firebase_admin import auth as firebase_admin_auth
from firebase_admin.exceptions import FirebaseError

from app.schemas.ride_listing import RideListingCreate
from app.database import (
    driver_listing_db,
    passenger_favorites_db,
    passenger_identity_db,
    passenger_request_db,
    payment_db,
)
from app.main import app
from app.services import firebase_auth


real_get_firebase_app = firebase_auth._get_firebase_app


@pytest.fixture
def firebase_client(tmp_path, monkeypatch):
    database_path = tmp_path / "test_firebase_auth.db"
    for database_module in (
        driver_listing_db,
        passenger_favorites_db,
        passenger_request_db,
        payment_db,
    ):
        monkeypatch.setattr(
            database_module,
            "DATABASE_PATH",
            database_path,
        )

    monkeypatch.setattr(
        passenger_identity_db,
        "DATABASE_PATH",
        database_path,
    )
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "test-firebase-project")
    monkeypatch.setenv(
        "FAST_STUDENT_EMAIL_DOMAIN",
        "isb.nu.edu.pk",
    )
    monkeypatch.setattr(
        firebase_auth,
        "_get_firebase_app",
        lambda: object(),
    )

    app.dependency_overrides.clear()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def install_token_verifier(monkeypatch, claims_by_token):
    def verify_id_token(token, app, check_revoked):
        assert check_revoked is True
        token_result = claims_by_token[token]
        if isinstance(token_result, Exception):
            raise token_result
        return token_result

    monkeypatch.setattr(
        firebase_auth.auth,
        "verify_id_token",
        verify_id_token,
    )


def verified_claims(uid="firebase-user-1"):
    return {
        "uid": uid,
        "email": "passenger@isb.nu.edu.pk",
        "email_verified": True,
    }


def test_verified_firebase_user_maps_to_stable_passenger_id(
    firebase_client,
    monkeypatch,
):
    install_token_verifier(
        monkeypatch,
        {
            "valid-token": verified_claims(),
            "other-user-token": verified_claims("firebase-user-2"),
        },
    )
    listing_id = driver_listing_db.save_ride_listing(
        RideListingCreate(
            driver_id=7,
            start_area="FAST Islamabad",
            destination_area="F-10",
            departure_time=(
                datetime.now(timezone.utc) + timedelta(hours=2)
            ),
            available_seats=2,
            vehicle_details="Honda Civic",
            fare=250,
        )
    )

    request_response = firebase_client.post(
        "/passenger/requests",
        json={"listing_id": listing_id},
        headers={"Authorization": "Bearer valid-token"},
    )
    favorite_response = firebase_client.put(
        f"/passenger/favorites/{listing_id}",
        headers={"Authorization": "Bearer valid-token"},
    )
    requests_response = firebase_client.get(
        "/passenger/requests",
        headers={"Authorization": "Bearer valid-token"},
    )
    favorites_response = firebase_client.get(
        "/passenger/favorites",
        headers={"Authorization": "Bearer valid-token"},
    )
    payments_response = firebase_client.get(
        "/passenger/payments",
        headers={"Authorization": "Bearer valid-token"},
    )
    other_user_favorites = firebase_client.get(
        "/passenger/favorites",
        headers={"Authorization": "Bearer other-user-token"},
    )
    other_user_requests = firebase_client.get(
        "/passenger/requests",
        headers={"Authorization": "Bearer other-user-token"},
    )
    other_user_payments = firebase_client.get(
        "/passenger/payments",
        headers={"Authorization": "Bearer other-user-token"},
    )

    assert request_response.status_code == 201
    assert request_response.json()["passenger_id"] > 0
    assert favorite_response.status_code == 200
    assert requests_response.status_code == 200
    assert requests_response.json()[0]["passenger_id"] == (
        request_response.json()["passenger_id"]
    )
    assert favorites_response.status_code == 200
    assert favorites_response.json()[0]["id"] == listing_id
    assert payments_response.status_code == 200
    assert payments_response.json() == []
    assert other_user_favorites.status_code == 200
    assert other_user_favorites.json() == []
    assert other_user_requests.status_code == 200
    assert other_user_requests.json() == []
    assert other_user_payments.status_code == 200
    assert other_user_payments.json() == []

    with passenger_identity_db.get_connection() as connection:
        row = connection.execute(
            """
            SELECT passenger_id, firebase_uid
            FROM passenger_identities
            WHERE firebase_uid = 'firebase-user-1'
            """
        ).fetchone()
        other_identity = connection.execute(
            """
            SELECT passenger_id
            FROM passenger_identities
            WHERE firebase_uid = 'firebase-user-2'
            """
        ).fetchone()

    assert row["firebase_uid"] == "firebase-user-1"
    assert row["passenger_id"] == request_response.json()["passenger_id"]
    assert row["passenger_id"] > 7
    assert other_identity["passenger_id"] != row["passenger_id"]


@pytest.mark.parametrize(
    "token,error",
    [
        ("invalid-token", firebase_admin_auth.InvalidIdTokenError(
            "invalid token"
        )),
        ("expired-token", firebase_admin_auth.ExpiredIdTokenError(
            "expired token",
            None,
        )),
    ],
)
def test_invalid_or_expired_firebase_token_is_unauthorized(
    firebase_client,
    monkeypatch,
    token,
    error,
):
    install_token_verifier(monkeypatch, {token: error})

    response = firebase_client.get(
        "/passenger/favorites",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Invalid or expired Firebase ID token."
    )
    assert response.headers["www-authenticate"] == "Bearer"


def test_missing_bearer_token_is_unauthorized(firebase_client):
    response = firebase_client.get("/passenger/favorites")

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "A Firebase bearer token is required."
    )
    assert response.headers["www-authenticate"] == "Bearer"


def test_firebase_verification_failure_logs_only_sanitized_diagnostic(
    firebase_client,
    monkeypatch,
    caplog,
):
    private_error_detail = "sensitive-error-detail"
    install_token_verifier(
        monkeypatch,
        {
            "valid-token": FirebaseError(
                "auth/insufficient-permission",
                private_error_detail,
            )
        },
    )

    with caplog.at_level(
        logging.ERROR,
        logger="app.services.firebase_auth",
    ):
        response = firebase_client.get(
            "/passenger/favorites",
            headers={"Authorization": "Bearer valid-token"},
        )

    assert response.status_code == 503
    assert (
        "exception_type=FirebaseError, "
        "error_code=auth/insufficient-permission"
        in caplog.text
    )
    assert private_error_detail not in caplog.text
    assert "valid-token" not in caplog.text


def test_unverified_email_is_forbidden(firebase_client, monkeypatch):
    claims = verified_claims()
    claims["email_verified"] = False
    install_token_verifier(monkeypatch, {"unverified-token": claims})

    response = firebase_client.get(
        "/passenger/favorites",
        headers={"Authorization": "Bearer unverified-token"},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "A verified FAST student email address is required."
    )
    with passenger_identity_db.get_connection() as connection:
        table_exists = connection.execute(
            """
            SELECT 1
            FROM sqlite_master
            WHERE type = 'table' AND name = 'passenger_identities'
            """
        ).fetchone()
    assert table_exists is None


@pytest.mark.parametrize(
    "email",
    [
        "passenger@lhr.nu.edu.pk",
        "passenger@nu.edu.pk",
        "passenger@isb.nu.edu.pk.attacker.test",
    ],
)
def test_email_outside_configured_domain_is_forbidden(
    firebase_client,
    monkeypatch,
    email,
):
    claims = verified_claims()
    claims["email"] = email
    install_token_verifier(monkeypatch, {"wrong-domain-token": claims})

    response = firebase_client.get(
        "/passenger/favorites",
        headers={"Authorization": "Bearer wrong-domain-token"},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == (
        "This email domain is not eligible for FAST RideMatch."
    )


def test_missing_allowed_domain_configuration_fails_closed(
    firebase_client,
    monkeypatch,
):
    monkeypatch.delenv("FAST_STUDENT_EMAIL_DOMAIN")
    install_token_verifier(
        monkeypatch,
        {"valid-token": verified_claims()},
    )

    response = firebase_client.get(
        "/passenger/favorites",
        headers={"Authorization": "Bearer valid-token"},
    )

    assert response.status_code == 503
    assert response.json()["detail"] == (
        "FAST student email domain is not configured."
    )


def test_missing_firebase_project_configuration_fails_closed(
    firebase_client,
    monkeypatch,
):
    monkeypatch.setattr(
        firebase_auth,
        "_get_firebase_app",
        real_get_firebase_app,
    )
    monkeypatch.delenv("FIREBASE_PROJECT_ID")
    install_token_verifier(
        monkeypatch,
        {"valid-token": verified_claims()},
    )

    response = firebase_client.get(
        "/passenger/favorites",
        headers={"Authorization": "Bearer valid-token"},
    )

    assert response.status_code == 503
    assert response.json()["detail"] == (
        "Firebase project configuration is not available."
    )
