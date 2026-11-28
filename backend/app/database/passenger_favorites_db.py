import sqlite3
from pathlib import Path


DATABASE_PATH = (
    Path(__file__).resolve().parents[2]
    / "ride_match.db"
)


def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_passenger_favorites_table():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS passenger_favorites (
                passenger_id INTEGER NOT NULL,
                listing_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                PRIMARY KEY (passenger_id, listing_id),
                FOREIGN KEY (listing_id)
                    REFERENCES ride_listings(id)
                    ON DELETE CASCADE
            )
        """)
        connection.commit()


def save_passenger_favorite(
    passenger_id: int,
    listing_id: int,
    created_at: str
):
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO passenger_favorites (
                passenger_id,
                listing_id,
                created_at
            )
            VALUES (?, ?, ?)
            ON CONFLICT(passenger_id, listing_id) DO NOTHING
            """,
            (passenger_id, listing_id, created_at)
        )

        row = connection.execute(
            """
            SELECT
                ride_listings.id,
                ride_listings.driver_id,
                ride_listings.start_area,
                ride_listings.destination_area,
                ride_listings.departure_time,
                ride_listings.available_seats,
                ride_listings.vehicle_details,
                ride_listings.fare,
                ride_listings.status,
                passenger_favorites.created_at AS favorited_at
            FROM passenger_favorites
            JOIN ride_listings
              ON ride_listings.id = passenger_favorites.listing_id
            WHERE passenger_favorites.passenger_id = ?
              AND passenger_favorites.listing_id = ?
            """,
            (passenger_id, listing_id)
        ).fetchone()

        return dict(row) if row is not None else None


def get_passenger_favorites(passenger_id: int):
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                ride_listings.id,
                ride_listings.driver_id,
                ride_listings.start_area,
                ride_listings.destination_area,
                ride_listings.departure_time,
                ride_listings.available_seats,
                ride_listings.vehicle_details,
                ride_listings.fare,
                ride_listings.status,
                passenger_favorites.created_at AS favorited_at
            FROM passenger_favorites
            JOIN ride_listings
              ON ride_listings.id = passenger_favorites.listing_id
            WHERE passenger_favorites.passenger_id = ?
            ORDER BY passenger_favorites.created_at DESC,
                     passenger_favorites.listing_id DESC
            """,
            (passenger_id,)
        ).fetchall()

        return [dict(row) for row in rows]


def delete_passenger_favorite(
    passenger_id: int,
    listing_id: int
):
    with get_connection() as connection:
        connection.execute(
            """
            DELETE FROM passenger_favorites
            WHERE passenger_id = ?
              AND listing_id = ?
            """,
            (passenger_id, listing_id)
        )
        connection.commit()
