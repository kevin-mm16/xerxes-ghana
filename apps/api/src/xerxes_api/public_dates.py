"""Public observation dates use UTC and never disclose the stored event time."""

from datetime import UTC, datetime


def public_observed_date(value: datetime) -> str:
    if value.tzinfo is None or value.utcoffset() is None:
        raise ValueError("An aware observation timestamp is required")
    return value.astimezone(UTC).date().isoformat()
