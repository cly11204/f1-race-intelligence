from pathlib import Path
import joblib
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent

def load_inputs():
    path = ROOT / 'models' / '08e'
    return joblib.load(path / 'model_A.joblib'), pd.read_csv(path / 'scenario_training_rows.csv')

def build_surface(bundle, data, circuit, driver, race_laps, pit_loss=22.0):
    context = data[data.circuit_short_name == circuit]
    driver_rows = context[context.driver_number == driver].sort_values('race_lap')
    if driver_rows.empty or bundle['mode'] != 'absolute':
        raise ValueError('Missing driver context or unsupported prediction mode')
    row = driver_rows.iloc[0]
    support = context.groupby(['compound','tyre_age']).size()
    records = []
    for c in sorted(context.compound.unique()):
        if c not in ('SOFT','MEDIUM','HARD'): continue
        for start in range(1, race_laps+1):
            for lap in range(start, race_laps+1):
                age = lap-start+1
                r = row.to_dict()
                r.update(compound=c, race_lap=lap, race_lap_squared=lap**2, tyre_age=age, tyre_age_squared=age**2, laps_in_stint=age, era_tyre_age=row.is_new_regulation_era*age, era_race_lap=row.is_new_regulation_era*lap, temperature_tyre_interaction=row.track_temperature*age, start=start, supported=bool(support.get((c,age),0)>=3))
                for tire in ('soft','medium'):
                    r[tire+'_age'] = age if c==tire.upper() else 0
                    r[tire+'_age_squared'] = r[tire+'_age']**2
                records.append(r)
    frame = pd.DataFrame(records)
    frame['pace'] = bundle['model'].predict(frame[bundle['features']])
    frame['supported'] &= np.isfinite(frame.pace) & (frame.pace>0)
    return frame[['start','race_lap','compound','tyre_age','pace','supported']], dict(circuit=circuit,race_laps=race_laps,pit_loss=pit_loss)
