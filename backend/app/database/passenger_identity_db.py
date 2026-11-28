import sqlite3
from pathlib import Path


DATABASE_PATH: Path | None = None

LEGACY_ID_COLUMNS = (
    ("ride_requests", "passenger_id"),
    ("passenger_favorites", "passenger_id"),
    ("payment_records", "passenger_id"),
    ("ride_listings", "driver_id"),
)


def get_connection():
    if DATABASE_PATH is None:
        from app.database.driver_listing_db import DATABASE_PATH as path
    else:
        path = DATABASE_PATH

    connection = sqlite3.connect(path)
    connection.row_factory = sqlite3.Row
    return connection


def _highest_existing_identity_id(connection) -> int:
    highest_id = 0

    for table_name, column_name in LEGACY_ID_COLUMNS:
        table_exists = connection.execute(
            """
            SELECT 1
            FROM sqlite_master
            WHERE type = 'table' AND name = ?
            """,
            (table_name,),
        ).fetchone()

        if table_exists is None:
            continue

        row = connection.execute(
            f"SELECT MAX({column_name}) FROM {table_name}"
        ).fetchone()

        if row[0] is not None:
            highest_id = max(highest_id, int(row[0]))

    return highest_id


def get_or_create_passenger_id(firebase_uid: str) -> int:
    connection = get_connection()

    try:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS passenger_identities (
                passenger_id INTEGER PRIMARY KEY,
                firebase_uid TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        connection.commit()
        connection.execute("BEGIN IMMEDIATE")

        existing_identity = connection.execute(
            """
            SELECT passenger_id
            FROM passenger_identities
            WHERE firebase_uid = ?
            """,
            (firebase_uid,),
        ).fetchone()

        if existing_identity is not None:
            connection.commit()
            return int(existing_identity["passenger_id"])

        highest_identity = connection.execute(
            "SELECT MAX(passenger_id) FROM passenger_identities"
        ).fetchone()[0]
        passenger_id = max(
            int(highest_identity or 0),
            _highest_existing_identity_id(connection),
        ) + 1

        connection.execute(
            """
            INSERT INTO passenger_identities (
                passenger_id,
                firebase_uid
            )
            VALUES (?, ?)
            """,
            (passenger_id, firebase_uid),
        )
        connection.commit()
        return passenger_id
    except sqlite3.Error:
        connection.rollback()
        raise
    finally:
        connection.close()
