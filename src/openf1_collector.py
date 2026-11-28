import time
import logging

import requests
import pandas as pd

from src.config import RAW_DIR

BASE_URL = "https://api.openf1.org/v1"

logger = logging.getLogger(__name__)

ENDPOINTS = [
    "laps",
    "stints",
    "weather",
    "pit",
    "drivers",
    "race_control",
]


def fetch_endpoint(endpoint, params):
    """Retrieve data with retry handling."""

    for attempt in range(3):

        response = requests.get(
            f"{BASE_URL}/{endpoint}",
            params=params,
            timeout=60,
        )

        if response.status_code == 429:
            time.sleep(10 * (attempt + 1))
            continue

        response.raise_for_status()

        return pd.DataFrame(response.json())

    raise RuntimeError(
        f"Unable to retrieve {endpoint}"
    )


def collect_full_race(year, country):
    """Collect all core datasets for one race."""

    sessions = fetch_endpoint(
        "sessions",
        {
            "year": year,
            "country_name": country,
            "session_name": "Race",
        },
    )

    if len(sessions) != 1:
        raise ValueError(
            f"Expected one race, found {len(sessions)}"
        )

    session_key = int(
        sessions.iloc[0]["session_key"]
    )

    output_dir = (
        RAW_DIR
        / "openf1"
        / str(year)
        / str(session_key)
    )

    output_dir.mkdir(
        parents=True,
        exist_ok=True,
    )

    sessions.to_csv(
        output_dir / "session.csv",
        index=False,
    )

    results = {}

    for endpoint in ENDPOINTS:

        path = output_dir / f"{endpoint}.csv"

        if path.exists():
            df = pd.read_csv(path)

        else:
            print(f"Downloading {endpoint}...")

            df = fetch_endpoint(
                endpoint,
                {"session_key": session_key},
            )

            df.to_csv(path, index=False)

            time.sleep(1)

        results[endpoint] = df

        print(f"{endpoint}: {len(df)} rows")

    print(f"\nData saved to {output_dir}")

    return results
