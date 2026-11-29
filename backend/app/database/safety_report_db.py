
from contextlib import closing
from datetime import datetime, timezone

from app.database.driver_listing_db import get_connection


def create_safety_report_table(connection):
    connection.execute("""
        CREATE TABLE IF NOT EXISTS safety_reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            reporter_role TEXT NOT NULL
                CHECK (reporter_role IN ('passenger', 'driver')),
            reporter_id INTEGER NOT NULL,
            category TEXT NOT NULL,
            description TEXT NOT NULL,
            listing_id INTEGER,
            status TEXT NOT NULL DEFAULT 'submitted',
            created_at TEXT NOT NULL
        )
    """)

    connection.execute("""
        CREATE INDEX IF NOT EXISTS idx_safety_reports_owner
        ON safety_reports(reporter_role, reporter_id, created_at DESC)
    """)


def submit_safety_report(
    reporter_role,
    reporter_id,
    category,
    description,
    listing_id=None
):
    with closing(get_connection()) as connection:
        with connection:
            create_safety_report_table(connection)

            cursor = connection.execute("""
                INSERT INTO safety_reports (
                    reporter_role,
                    reporter_id,
                    category,
                    description,
                    listing_id,
                    status,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?, 'submitted', ?)
            """, (
                reporter_role,
                reporter_id,
                category,
                description,
                listing_id,
                datetime.now(timezone.utc).isoformat()
            ))

            row = connection.execute("""
                SELECT id, reporter_role, category, description,
                       listing_id, status, created_at
                FROM safety_reports
                WHERE id = ?
            """, (cursor.lastrowid,)).fetchone()

            return dict(row)


def get_safety_reports(reporter_role, reporter_id):
    with closing(get_connection()) as connection:
        with connection:
            create_safety_report_table(connection)

            rows = connection.execute("""
                SELECT id, reporter_role, category, description,
                       listing_id, status, created_at
                FROM safety_reports
                WHERE reporter_role = ?
                  AND reporter_id = ?
                ORDER BY created_at DESC, id DESC
            """, (reporter_role, reporter_id)).fetchall()

            return [dict(row) for row in rows]
