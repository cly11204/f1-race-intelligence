
import pandas as pd
import numpy as np

import os
import time
import logging

from pathlib import Path
from tqdm import tqdm

ROOT = Path(__file__).resolve().parents[1]

RAW_PATH = ROOT / "data" / "raw" / "openf1"

INTERIM_PATH = ROOT / "data" / "interim"

ETL_PATH = INTERIM_PATH / "multi_season"

REPORTS_PATH = ROOT / "reports"

LAP_KEYS = [
    "session_key",
    "driver_number",
    "lap_number"
]

DRIVER_KEYS = [
    "session_key",
    "driver_number"
]

REQUIRED_FILES = [
    "session",
    "laps",
    "stints",
    "drivers",
    "weather",
    "pit",
    "race_control"
]

logger = logging.getLogger("f1_etl")


def load_race_data(year, session_key):

    race_path = (
        RAW_PATH
        / str(int(year))
        / str(int(session_key))
    )

    datasets = {}

    for name in REQUIRED_FILES:

        file_path = race_path / f"{name}.csv"

        if not file_path.exists():

            raise FileNotFoundError(
                f"Missing dataset: {file_path}"
            )

        datasets[name] = pd.read_csv(file_path)

        if datasets[name].empty:

            raise ValueError(
                f"Empty dataset: {name}"
            )

    return datasets


def convert_numeric(df, columns):

    df = df.copy()

    for column in columns:

        if column in df.columns:

            df[column] = pd.to_numeric(
                df[column],
                errors="coerce"
            )

    return df


def convert_datetime(df, columns):

    df = df.copy()

    for column in columns:

        if column in df.columns:

            df[column] = pd.to_datetime(
                df[column],
                utc=True,
                format="mixed",
                errors="coerce"
            )

    return df


def require_columns(df, columns, name):

    missing = [
        column
        for column in columns
        if column not in df.columns
    ]

    if missing:

        raise ValueError(
            f"{name} missing columns: {missing}"
        )


def normalize_integer_keys(df, columns):

    df = df.copy()

    for column in columns:

        values = pd.to_numeric(
            df[column],
            errors="coerce"
        )

        valid = (
            values.notna()
            & np.isfinite(values)
            & values.mod(1).eq(0)
        )

        df[column] = values.where(valid)

    df = df.dropna(subset=columns)

    for column in columns:

        df[column] = df[column].astype("int64")

    return df


def clean_laps(laps):

    laps = laps.copy()

    require_columns(
        laps,
        LAP_KEYS + ["lap_duration", "date_start"],
        "laps"
    )

    numeric_columns = [
        "session_key",
        "meeting_key",
        "driver_number",
        "lap_number",
        "lap_duration",
        "duration_sector_1",
        "duration_sector_2",
        "duration_sector_3",
        "i1_speed",
        "i2_speed",
        "st_speed"
    ]

    laps = convert_numeric(
        laps,
        numeric_columns
    )

    laps = convert_datetime(
        laps,
        ["date_start"]
    )

    laps = normalize_integer_keys(
        laps,
        LAP_KEYS
    )

    laps = laps[
        laps["lap_number"] > 0
    ].copy()

    laps = laps.drop(
        columns=[
            "segments_sector_1",
            "segments_sector_2",
            "segments_sector_3"
        ],
        errors="ignore"
    )

    # Remove identical duplicate records.
    laps = laps.drop_duplicates()

    # Conflicting duplicate lap keys require investigation.
    if laps.duplicated(LAP_KEYS).any():

        raise ValueError(
            "Conflicting duplicate lap records"
        )

    laps["has_valid_lap_time"] = (
        laps["lap_duration"].notna()
        & np.isfinite(laps["lap_duration"])
        & laps["lap_duration"].gt(0)
    )

    laps["is_first_lap"] = (
        laps["lap_number"] == 1
    )

    return (
        laps.sort_values(LAP_KEYS)
        .reset_index(drop=True)
    )


def clean_stints(stints):

    stints = stints.copy()

    required = DRIVER_KEYS + [
        "stint_number",
        "lap_start",
        "lap_end",
        "compound",
        "tyre_age_at_start"
    ]

    require_columns(
        stints,
        required,
        "stints"
    )

    stints = convert_numeric(
        stints,
        [
            "session_key",
            "driver_number",
            "stint_number",
            "lap_start",
            "lap_end",
            "tyre_age_at_start"
        ]
    )

    stints = normalize_integer_keys(
        stints,
        DRIVER_KEYS + [
            "stint_number",
            "lap_start",
            "lap_end"
        ]
    )

    stints["compound"] = (
        stints["compound"]
        .astype("string")
        .str.upper()
        .str.strip()
    )

    stints = stints[
        (stints["lap_start"] > 0)
        &
        (stints["lap_end"] >= stints["lap_start"])
    ].copy()

    stints = stints.drop_duplicates()

    stint_keys = DRIVER_KEYS + ["stint_number"]

    if stints.duplicated(stint_keys).any():

        raise ValueError(
            "Conflicting duplicate stint records"
        )

    return stints


def merge_tire_stints(laps, stints):

    stint_columns = DRIVER_KEYS + [
        "stint_number",
        "lap_start",
        "lap_end",
        "compound",
        "tyre_age_at_start"
    ]

    candidates = laps[LAP_KEYS].merge(
        stints[stint_columns],
        on=DRIVER_KEYS,
        how="inner"
    )

    matches = candidates[
        candidates["lap_number"].between(
            candidates["lap_start"],
            candidates["lap_end"]
        )
    ].copy()

    if matches.duplicated(LAP_KEYS).any():

        raise ValueError(
            "Overlapping tire stints detected"
        )

    merged = laps.merge(
        matches,
        on=LAP_KEYS,
        how="left",
        validate="one_to_one"
    )

    merged["tyre_age"] = (
        merged["tyre_age_at_start"]
        + merged["lap_number"]
        - merged["lap_start"]
    )

    merged["has_tire_data"] = (
        merged["compound"].notna()
        & merged["compound"].ne("UNKNOWN")
        & merged["tyre_age"].notna()
        & np.isfinite(merged["tyre_age"])
        & merged["tyre_age"].ge(0)
    ).fillna(False)

    return merged


def merge_driver_data(laps, drivers):

    drivers = normalize_integer_keys(
        drivers,
        DRIVER_KEYS
    )

    require_columns(
        drivers,
        DRIVER_KEYS + ["team_name"],
        "drivers"
    )

    optional_columns = [
        "full_name",
        "name_acronym",
        "team_name",
        "team_colour"
    ]

    columns = DRIVER_KEYS + [
        column
        for column in optional_columns
        if column in drivers.columns
    ]

    drivers = (
        drivers[columns]
        .drop_duplicates()
    )

    if drivers.duplicated(DRIVER_KEYS).any():

        raise ValueError(
            "Conflicting driver metadata"
        )

    merged = laps.merge(
        drivers,
        on=DRIVER_KEYS,
        how="left",
        validate="many_to_one"
    )

    merged["has_driver_data"] = (
        merged["team_name"].notna()
    )

    return merged


def merge_session_data(laps, session):

    require_columns(
        session,
        ["session_key", "year", "circuit_short_name"],
        "session"
    )

    session = normalize_integer_keys(
        session,
        ["session_key"]
    )

    if len(session) != 1:

        raise ValueError(
            "Expected one race session"
        )

    if not laps["session_key"].eq(
        session.iloc[0]["session_key"]
    ).all():

        raise ValueError(
            "Session metadata mismatch"
        )

    laps = laps.copy()

    metadata_columns = [
        "year",
        "meeting_key",
        "circuit_key",
        "circuit_short_name",
        "country_name",
        "location",
        "session_name"
    ]

    for column in metadata_columns:

        if column in session.columns:

            laps[column] = session.iloc[0][column]

    laps["year"] = int(
        session.iloc[0]["year"]
    )

    laps["regulation_era"] = np.where(
        laps["year"] >= 2026,
        "2026_regulations",
        "2022_2025_regulations"
    )

    laps["session_date_start"] = pd.to_datetime(
        session.iloc[0].get("date_start"),
        utc=True,
        errors="coerce"
    )

    laps["observed_race_laps"] = (
        laps["lap_number"].max()
    )

    return laps


def clean_weather(weather):

    require_columns(
        weather,
        ["session_key", "date"],
        "weather"
    )

    weather = normalize_integer_keys(
        weather,
        ["session_key"]
    )

    weather = convert_datetime(
        weather,
        ["date"]
    )

    weather = convert_numeric(
        weather,
        [
            "air_temperature",
            "track_temperature",
            "humidity",
            "pressure",
            "rainfall",
            "wind_speed",
            "wind_direction"
        ]
    )

    weather = weather.dropna(
        subset=["date"]
    )

    weather = weather.drop_duplicates()

    if weather.duplicated(
        ["session_key", "date"]
    ).any():

        raise ValueError(
            "Conflicting weather observations"
        )

    return weather.sort_values("date")


def merge_weather_data(laps, weather):

    weather = clean_weather(weather)

    weather_columns = [
        "session_key",
        "date",
        "air_temperature",
        "track_temperature",
        "humidity",
        "pressure",
        "rainfall",
        "wind_speed",
        "wind_direction"
    ]

    weather = weather[
        [
            column
            for column in weather_columns
            if column in weather.columns
        ]
    ].copy()

    weather = weather.rename(
        columns={"date": "weather_date"}
    )

    valid_laps = laps[
        laps["date_start"].notna()
    ].copy()

    missing_dates = laps[
        laps["date_start"].isna()
    ].copy()

    merged = pd.merge_asof(
        valid_laps.sort_values("date_start"),
        weather.sort_values("weather_date"),
        left_on="date_start",
        right_on="weather_date",
        by="session_key",
        direction="backward",
        tolerance=pd.Timedelta("5min")
    )

    merged = pd.concat(
        [merged, missing_dates],
        ignore_index=True
    )

    merged["has_weather_data"] = (
        merged["weather_date"].notna()
    )

    merged["weather_age_seconds"] = (
        merged["date_start"]
        - merged["weather_date"]
    ).dt.total_seconds()

    return (
        merged.sort_values(LAP_KEYS)
        .reset_index(drop=True)
    )


def merge_pit_data(laps, pit):

    require_columns(
        pit,
        LAP_KEYS,
        "pit"
    )

    pit = normalize_integer_keys(
        pit,
        LAP_KEYS
    )

    pit = pit.drop_duplicates()

    pit_summary = (
        pit.groupby(LAP_KEYS)
        .size()
        .rename("pit_event_count")
        .reset_index()
    )

    merged = laps.merge(
        pit_summary,
        on=LAP_KEYS,
        how="left",
        validate="one_to_one"
    )

    merged["pit_event_count"] = (
        merged["pit_event_count"]
        .fillna(0)
        .astype(int)
    )

    merged["has_pit_event"] = (
        merged["pit_event_count"] > 0
    )

    return merged


def create_lap_flags(laps):

    laps = laps.copy()

    if "is_pit_out_lap" in laps.columns:

        pit_out = (
            laps["is_pit_out_lap"]
            .astype("string")
            .str.strip()
            .str.lower()
            .map({
                "true": True,
                "false": False,
                "1": True,
                "0": False,
                "1.0": True,
                "0.0": False
            })
            .astype("boolean")
        )

    else:

        pit_out = pd.Series(
            pd.NA,
            index=laps.index,
            dtype="boolean"
        )

    laps["is_pit_out_lap"] = pit_out

    laps["has_known_pit_out_status"] = (
        pit_out.notna()
    )

    laps["is_preliminary_pace_lap"] = (
        laps["has_valid_lap_time"]
        & laps["has_tire_data"]
        & laps["has_driver_data"]
        & ~laps["is_first_lap"]
        & ~laps["has_pit_event"]
        & pit_out.eq(False).fillna(False)
    )

    return laps


def clean_race_control(race_control, year):

    race_control = race_control.copy()

    require_columns(
        race_control,
        ["session_key", "date"],
        "race_control"
    )

    race_control = normalize_integer_keys(
        race_control,
        ["session_key"]
    )

    race_control = convert_datetime(
        race_control,
        ["date"]
    )

    race_control = race_control.dropna(
        subset=["date"]
    )

    race_control["year"] = int(year)

    return (
        race_control.drop_duplicates()
        .sort_values(["session_key", "date"])
        .reset_index(drop=True)
    )


def process_race(year, session_key):

    data = load_race_data(
        year,
        session_key
    )

    for name, df in data.items():

        require_columns(
            df,
            ["session_key"],
            name
        )

        keys = pd.to_numeric(
            df["session_key"],
            errors="coerce"
        )

        if not keys.eq(int(session_key)).all():

            raise ValueError(
                f"{name}: session key mismatch"
            )

    raw_rows = len(data["laps"])

    laps = clean_laps(data["laps"])

    stints = clean_stints(data["stints"])

    cleaned_rows = len(laps)

    laps = merge_tire_stints(
        laps,
        stints
    )

    laps = merge_driver_data(
        laps,
        data["drivers"]
    )

    laps = merge_session_data(
        laps,
        data["session"]
    )

    laps = merge_weather_data(
        laps,
        data["weather"]
    )

    laps = merge_pit_data(
        laps,
        data["pit"]
    )

    laps = create_lap_flags(laps)

    events = clean_race_control(
        data["race_control"],
        year
    )

    assert len(laps) == cleaned_rows, (
        "Lap count changed during joins"
    )

    assert not laps.duplicated(LAP_KEYS).any()

    assert laps["year"].eq(int(year)).all()

    report = {

        "year": int(year),

        "session_key": int(session_key),

        "circuit": laps[
            "circuit_short_name"
        ].iloc[0],

        "raw_laps": raw_rows,

        "cleaned_laps": len(laps),

        "drivers": laps[
            "driver_number"
        ].nunique(),

        "valid_lap_times": int(
            laps["has_valid_lap_time"].sum()
        ),

        "preliminary_pace_laps": int(
            laps["is_preliminary_pace_lap"].sum()
        ),

        "tire_coverage": float(
            laps["has_tire_data"].mean()
        ),

        "weather_coverage": float(
            laps["has_weather_data"].mean()
        ),

        "driver_coverage": float(
            laps["has_driver_data"].mean()
        ),

        "race_control_events": len(events),

        "status": "success"
    }

    return laps, events, report


def save_csv_atomic(df, path):

    path = Path(path)

    path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    temporary_path = path.with_suffix(
        ".tmp"
    )

    df.to_csv(
        temporary_path,
        index=False
    )

    os.replace(
        temporary_path,
        path
    )


def run_batch_etl(races):

    reports = []

    report_path = (
        REPORTS_PATH / "etl_manifest.csv"
    )

    for _, race in tqdm(
        races.iterrows(),
        total=len(races),
        desc="Processing historical races"
    ):

        year = int(race["year"])

        session_key = int(
            race["session_key"]
        )

        start_time = time.perf_counter()

        try:

            laps, events, report = process_race(
                year,
                session_key
            )

            output_path = (
                ETL_PATH
                / str(year)
                / str(session_key)
            )

            save_csv_atomic(
                laps,
                output_path / "cleaned_laps.csv"
            )

            save_csv_atomic(
                events,
                output_path / "race_control.csv"
            )

            report["output_path"] = str(
                output_path / "cleaned_laps.csv"
            )

            logger.info(
                f"Processed {year}/{session_key}"
            )

        except Exception as error:

            report = {

                "year": year,

                "session_key": session_key,

                "status": "failed",

                "message": str(error)
            }

            logger.error(
                f"{year}/{session_key}: {error}"
            )

        report["processing_seconds"] = round(
            time.perf_counter() - start_time,
            4
        )

        reports.append(report)

        save_csv_atomic(
            pd.DataFrame(reports),
            report_path
        )

    return pd.DataFrame(reports)


