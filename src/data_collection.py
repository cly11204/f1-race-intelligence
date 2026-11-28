import logging
import requests
import pandas as pd

from src.config import RAW_DIR

logger = logging.getLogger(__name__)

BASE_URL = "https://api.openf1.org/v1"


def fetch_data(endpoint, params):
    """Retrieve data from the OpenF1 API."""

    response = requests.get(
        f"{BASE_URL}/{endpoint}",
        params=params,
        timeout=60,
    )

    response.raise_for_status()

    return pd.DataFrame(response.json())


def collect_race(year, country, force=False):
    """Download historical race lap data."""

    output_path = RAW_DIR / (
        f"{year}_{country.lower().replace(' ', '_')}.csv"
    )

    if output_path.exists() and not force:
        return pd.read_csv(output_path)

    sessions = fetch_data(
        "sessions",
        {
            "year": year,
            "country_name": country,
            "session_name": "Race",
        },
    )

    if sessions.empty:
        raise ValueError("No matching race found.")

    if len(sessions) != 1:
        raise ValueError("Multiple matching races found.")

    session_key = int(sessions.iloc[0]["session_key"])

    laps = fetch_data(
        "laps",
        {"session_key": session_key},
    )

    if laps.empty:
        raise ValueError("No lap data returned.")

    laps["season"] = year
    laps["country"] = country

    laps.to_csv(output_path, index=False)

    print(f"Saved {len(laps)} rows to {output_path}")

    return laps
