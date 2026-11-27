"""UTC calendar dates remain stable across offsets without exposing precise times."""

from datetime import datetime

import pytest

from xerxes_api.public_dates import public_observed_date


@pytest.mark.parametrize(
    "timestamp,expected",
    [
        ("2026-01-01T00:00:00+00:00", "2026-01-01"),
        ("2025-12-31T23:30:00-02:00", "2026-01-01"),
        ("2026-07-01T00:30:00+02:00", "2026-06-30"),
        ("2026-06-30T23:59:59.999999+00:00", "2026-06-30"),
    ],
)
def test_public_observed_date_uses_utc_calendar(timestamp, expected):
    assert public_observed_date(datetime.fromisoformat(timestamp)) == expected


def test_public_observed_date_rejects_missing_timezone():
    with pytest.raises(ValueError, match="aware observation timestamp"):
        public_observed_date(datetime(2026, 1, 1))
