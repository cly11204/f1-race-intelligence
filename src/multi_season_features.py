
"""
F1 Race Intelligence
Multi-season feature engineering utilities.
"""

import pandas as pd
import numpy as np

LAP_KEYS = [
    "session_key",
    "driver_number",
    "lap_number"
]

DRIVER_KEYS = [
    "session_key",
    "driver_number"
]

COMPOUNDS = [
    "SOFT",
    "MEDIUM",
    "HARD",
    "INTERMEDIATE",
    "WET"
]


def restore_data_types(data):

    data = data.copy()

    datetime_columns = [
        "date_start",
        "weather_date",
        "session_date_start"
    ]

    for column in datetime_columns:

        if column in data.columns:

            data[column] = pd.to_datetime(
                data[column],
                utc=True,
                format="mixed",
                errors="coerce"
            )

    boolean_columns = [
        "has_valid_lap_time",
        "is_first_lap",
        "has_tire_data",
        "has_driver_data",
        "has_weather_data",
        "has_pit_event",
        "is_pit_out_lap",
        "is_preliminary_pace_lap"
    ]

    for column in boolean_columns:

        if column in data.columns:

            data[column] = (
                data[column]
                .astype("string")
                .str.lower()
                .map({
                    "true": True,
                    "false": False,
                    "1": True,
                    "0": False
                })
                .astype("boolean")
            )

    return data


def classify_race_control(message):

    message = str(message).upper().strip()

    if (
        "VIRTUAL SAFETY CAR DEPLOYED" in message
        or "VSC DEPLOYED" in message
    ):

        return "VSC"

    if "SAFETY CAR DEPLOYED" in message:

        return "SC"

    if (
        "RED FLAG" in message
        and "DELETED" not in message
    ):

        return "RED"

    if (
        "VSC ENDING" in message
        or "SAFETY CAR IN THIS LAP" in message
    ):

        return "ENDING"

    if (
        "VSC ENDED" in message
        or "TRACK CLEAR" in message
        or "GREEN FLAG" in message
    ):

        return "GREEN_CANDIDATE"

    return "OTHER"


def flag_race_disruptions(laps, events):

    laps = laps.copy()

    laps["is_disrupted_lap"] = False

    laps["has_race_control_coverage"] = False

    for session_key, race_laps in laps.groupby(
        "session_key"
    ):

        race_events = events[
            events["session_key"] == session_key
        ].sort_values("date")

        if race_events.empty:

            continue

        laps.loc[
            race_laps.index,
            "has_race_control_coverage"
        ] = True

        race_end = race_laps["lap_end_time"].max()

        active_start = None

        intervals = []

        for _, event in race_events.iterrows():

            event_type = event["event_type"]

            event_time = event["date"]

            if pd.isna(event_time):

                continue

            scope = str(
                event.get("scope", "")
            ).upper()

            message = str(
                event.get("message", "")
            ).upper()

            if event_type in ["SC", "VSC", "RED"]:

                if active_start is None:

                    active_start = event_time

            elif event_type == "GREEN_CANDIDATE":

                is_global_clear = (
                    scope == "TRACK"
                    or "VSC ENDED" in message
                )

                if (
                    active_start is not None
                    and is_global_clear
                ):

                    intervals.append(
                        (active_start, event_time)
                    )

                    active_start = None

        if (
            active_start is not None
            and pd.notna(race_end)
        ):

            intervals.append(
                (active_start, race_end)
            )

        for start, end in intervals:

            overlap = (
                race_laps["date_start"].lt(end)
                &
                race_laps["lap_end_time"].gt(start)
            )

            affected_indices = race_laps[
                overlap
            ].index

            laps.loc[
                affected_indices,
                "is_disrupted_lap"
            ] = True

    return laps


def build_circuit_history(race_reference):

    history = race_reference.copy()

    history = history.sort_values(
        "session_date_start"
    )

    history["circuit_reference_pace"] = (

        history.groupby(
            "circuit_short_name"
        )["race_median_pace"]

        .transform(
            lambda s: s.shift(1)
            .rolling(3, min_periods=1)
            .median()
        )
    )

    history["prior_circuit_races"] = (

        history.groupby(
            "circuit_short_name"
        ).cumcount()
    )

    return history


def build_tire_features(data):

    data = data.copy()

    data["tyre_age_squared"] = (
        data["tyre_age"] ** 2
    )

    data["tyre_age_cubed"] = (
        data["tyre_age"] ** 3
    )

    data["tyre_age_log"] = np.log1p(
        data["tyre_age"].where(
            data["tyre_age"] >= 0
        )
    )

    return data


def build_compound_interactions(data):

    data = data.copy()

    for compound in COMPOUNDS:

        name = compound.lower()

        indicator = (
            data["compound"] == compound
        ).astype(int)

        data[f"{name}_indicator"] = indicator

        data[f"{name}_age"] = (

            data["tyre_age"] * indicator
        )

        data[f"{name}_age_squared"] = (

            data["tyre_age_squared"]
            * indicator
        )

    return data


def build_race_features(data):

    data = data.copy()

    data["race_lap"] = data["lap_number"]

    data["race_lap_squared"] = (
        data["race_lap"] ** 2
    )

    data["race_lap_log"] = np.log1p(
        data["race_lap"]
    )

    data["laps_in_stint"] = (

        data["lap_number"]

        - data["lap_start"]

        + 1
    )

    data["is_new_regulation_era"] = (

        data["year"] >= 2026

    ).astype(int)

    return data


def build_driver_history(summary):

    summary = summary.copy()

    summary = summary.sort_values(
        "session_date_start"
    )

    group = summary.groupby("driver_number")

    summary["driver_pace_last_3"] = (
        group["driver_race_pace"]
        .transform(
            lambda s: s.shift(1)
            .rolling(3, min_periods=1)
            .mean()
        )
    )

    summary["driver_pace_last_5"] = (
        group["driver_race_pace"]
        .transform(
            lambda s: s.shift(1)
            .rolling(5, min_periods=1)
            .mean()
        )
    )

    summary["driver_consistency_last_5"] = (
        group["driver_race_consistency"]
        .transform(
            lambda s: s.shift(1)
            .rolling(5, min_periods=1)
            .mean()
        )
    )

    summary["driver_prior_races"] = (
        group.cumcount()
    )

    summary["driver_pace_momentum"] = (
        summary["driver_pace_last_3"]
        - summary["driver_pace_last_5"]
    )

    return summary


def build_team_history(summary):

    summary = summary.copy()

    summary = summary.sort_values(
        "session_date_start"
    )

    group = summary.groupby("team_name")

    summary["team_pace_last_3"] = (

        group["team_race_pace"]

        .transform(
            lambda s: s.shift(1)
            .rolling(3, min_periods=1)
            .mean()
        )
    )

    summary["team_pace_last_5"] = (

        group["team_race_pace"]

        .transform(
            lambda s: s.shift(1)
            .rolling(5, min_periods=1)
            .mean()
        )
    )

    summary["team_consistency_last_5"] = (

        group["team_race_consistency"]

        .transform(
            lambda s: s.shift(1)
            .rolling(5, min_periods=1)
            .mean()
        )
    )

    summary["team_prior_races"] = (

        group.cumcount()
    )

    summary["team_pace_momentum"] = (

        summary["team_pace_last_3"]

        - summary["team_pace_last_5"]
    )

    return summary


def build_weather_features(data):

    data = data.copy()

    data["temperature_difference"] = (
        data["track_temperature"]
        - data["air_temperature"]
    )

    data["track_temperature_squared"] = (
        data["track_temperature"] ** 2
    )

    data["temperature_tyre_interaction"] = (
        data["track_temperature"]
        * data["tyre_age"]
    )

    data["humidity_temperature_interaction"] = (
        data["humidity"]
        * data["track_temperature"]
    )

    data["is_wet_compound"] = (
        data["compound"].isin([
            "INTERMEDIATE",
            "WET"
        ])
    ).astype(int)

    return data


def build_live_features(data):

    data = data.copy()

    data = data.sort_values(
        DRIVER_KEYS + ["lap_number"]
    )

    group = data.groupby(DRIVER_KEYS)

    data["previous_lap_number"] = (

        group["lap_number"].shift(1)
    )

    data["previous_lap_time"] = (

        group["lap_duration"].shift(1)
    )

    data["previous_lap_was_normal"] = (

        group["is_normal_pace_lap"]
        .shift(1)
        .fillna(False)
    )

    data["has_consecutive_previous_lap"] = (

        data["lap_number"]

        - data["previous_lap_number"]

    ).eq(1)

    data["previous_lap_time"] = (

        data["previous_lap_time"].where(

            data["has_consecutive_previous_lap"]

            & data["previous_lap_was_normal"]
        )
    )

    return data


def build_rolling_features(data):

    data = data.copy()

    data = data.sort_values(
        DRIVER_KEYS + ["lap_number"]
    )

    data["eligible_historical_pace"] = (

        data["lap_duration"].where(
            data["is_normal_pace_lap"]
        )
    )

    group = data.groupby(DRIVER_KEYS)

    for window in [3, 5, 10]:

        data[f"rolling_pace_{window}"] = (

            group["eligible_historical_pace"]

            .transform(
                lambda s: s.shift(1)
                .rolling(window, min_periods=2)
                .mean()
            )
        )

    data["rolling_std_5"] = (

        group["eligible_historical_pace"]

        .transform(
            lambda s: s.shift(1)
            .rolling(5, min_periods=2)
            .std()
        )
    )

    data["live_pace_momentum"] = (

        data["rolling_pace_3"]

        - data["rolling_pace_10"]
    )

    return data


