import logging
import os
import threading
from dataclasses import dataclass

import firebase_admin
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth
from firebase_admin.exceptions import FirebaseError
from google.auth.exceptions import GoogleAuthError


FIREBASE_PROJECT_ID_ENV = "FIREBASE_PROJECT_ID"
FAST_STUDENT_EMAIL_DOMAIN_ENV = "FAST_STUDENT_EMAIL_DOMAIN"

_logger = logging.getLogger(__name__)
_bearer_scheme = HTTPBearer(auto_error=False)
_firebase_app_lock = threading.Lock()
_SAFE_FIREBASE_ERROR_CODES = {
    "auth/insufficient-permission",
    "auth/internal-error",
    "auth/network-request-failed",
    "auth/project-not-found",
    "auth/too-many-requests",
    "DEADLINE_EXCEEDED",
    "INTERNAL",
    "PERMISSION_DENIED",
    "RESOURCE_EXHAUSTED",
    "UNAUTHENTICATED",
    "UNAVAILABLE",
    "UNKNOWN",
}


def _safe_firebase_error_code(error: Exception) -> str:
    code = getattr(error, "code", None)
    if isinstance(code, str) and code in _SAFE_FIREBASE_ERROR_CODES:
        return code
    return "unknown"


@dataclass(frozen=True)
class VerifiedStudentIdentity:
    firebase_uid: str


def _get_firebase_app():
    project_id = os.getenv(FIREBASE_PROJECT_ID_ENV, "").strip()
    if not project_id:
        raise HTTPException(
            status_code=503,
            detail="Firebase project configuration is not available.",
        )

    with _firebase_app_lock:
        try:
            app = firebase_admin.get_app()
        except ValueError:
            try:
                app = firebase_admin.initialize_app(
                    options={"projectId": project_id}
                )
            except GoogleAuthError as error:
                raise HTTPException(
                    status_code=503,
                    detail="Firebase credentials are not available.",
                ) from error
            except ValueError as error:
                raise HTTPException(
                    status_code=503,
                    detail="Firebase app could not be initialized.",
                ) from error

    if app.project_id != project_id:
        raise HTTPException(
            status_code=503,
            detail="Firebase project configuration does not match.",
        )

    return app


def _verify_firebase_id_token(token: str) -> dict:
    app = _get_firebase_app()
    try:
        return auth.verify_id_token(
            token,
            app=app,
            check_revoked=True,
        )
    except (
        auth.InvalidIdTokenError,
        auth.UserDisabledError,
        auth.UserNotFoundError,
        ValueError,
    ) as error:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Firebase ID token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from error
    except (FirebaseError, GoogleAuthError) as error:
        _logger.error(
            "Firebase ID token verification failed "
            "(exception_type=%s, error_code=%s)",
            type(error).__name__,
            _safe_firebase_error_code(error),
        )
        raise HTTPException(
            status_code=503,
            detail="Firebase token verification is unavailable.",
        ) from error


def _get_allowed_email_domain() -> str:
    domain = os.getenv(FAST_STUDENT_EMAIL_DOMAIN_ENV, "").strip().lower()
    if (
        not domain
        or "@" in domain
        or any(character.isspace() for character in domain)
    ):
        raise HTTPException(
            status_code=503,
            detail="FAST student email domain is not configured.",
        )

    return domain


def get_verified_student_identity(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        _bearer_scheme
    ),
) -> VerifiedStudentIdentity:
    if credentials is None or not credentials.credentials.strip():
        raise HTTPException(
            status_code=401,
            detail="A Firebase bearer token is required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    claims = _verify_firebase_id_token(credentials.credentials)
    firebase_uid = claims.get("uid")
    email = claims.get("email")

    if not isinstance(firebase_uid, str) or not firebase_uid.strip():
        raise HTTPException(
            status_code=401,
            detail="Firebase token does not contain a valid user identity.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    firebase_uid = firebase_uid.strip()

    if claims.get("email_verified") is not True or not isinstance(email, str):
        raise HTTPException(
            status_code=403,
            detail="A verified FAST student email address is required.",
        )

    normalized_email = email.strip().lower()
    email_parts = normalized_email.rsplit("@", 1)
    if len(email_parts) != 2 or not email_parts[0]:
        raise HTTPException(
            status_code=403,
            detail="A verified FAST student email address is required.",
        )

    allowed_domain = _get_allowed_email_domain()
    if email_parts[1] != allowed_domain:
        raise HTTPException(
            status_code=403,
            detail="This email domain is not eligible for FAST RideMatch.",
        )

    return VerifiedStudentIdentity(firebase_uid=firebase_uid)
