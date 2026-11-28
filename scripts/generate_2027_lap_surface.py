#!/usr/bin/env python3
"""Experimental 2027 pre-race lap-time surface, using trusted local APEX 08e Model A.
No data fabrication: unsupported driver/circuit/compound combinations are omitted.
"""
from pathlib import Path
import argparse, json, re, warnings
import numpy as np
import pandas as pd

ALIASES = {'melbourne':'melbourne','shanghai':'shanghai','suzuka':'suzuka','miami':'miami','montreal':'montreal','monaco':'monaco','barcelona':'barcelona','silverstone':'silverstone','spa':'spa','spielberg':'spielberg','budapest':'hungaroring','hungary':'hungaroring','zandvoort':'zandvoort','monza':'monza','baku':'baku','austin':'austin','mexicocity':'mexicocity','saopaulo':'interlagos','interlagos':'interlagos','lusail':'lusail','yasmarina':'yasmarina','abudhabi':'yasmarina','jeddah':'jeddah','lasvegas':'lasvegas','sakhir':'sakhir','bahrain':'sakhir'}
def norm(v):return re.sub('[^a-z0-9]','',str(v).lower())
def ckey(v):
 n=norm(v)
 for a,b in ALIASES.items():
  if a in n or b in n: return b
 return n

def read_frontend_dataset(path):
 text=path.read_text();m=re.search(r'FORECAST_DATASET:\s*SeasonDataset\s*=\s*(\{.*\})\s*;',text,re.S)
 if not m: raise ValueError(f'Could not parse forecast data: {path}')
 return json.loads(m.group(1))

def main(root:Path,min_samples:int,max_age:int):
 root=root.resolve()
 hist_path=root/'models/08e/scenario_training_rows.csv'
 model_path=root/'models/08e/model_A.joblib'
 meta_path=root/'models/08e/metadata.json'
 front_path=root/'web-v2/src/data/forecast.generated.ts'
 race_path=root/'data/processed/historical_race_results.csv'
 for p in [hist_path,model_path,meta_path,front_path,race_path]:
  if not p.exists():raise FileNotFoundError(f'Missing: {p}')
 import joblib
 meta=json.loads(meta_path.read_text());assert meta.get('target_mode')=='absolute' and meta.get('target')=='lap_duration', 'Model must predict absolute seconds'
 features=meta['features'];cat=meta['categorical_features'];model_bundle=joblib.load(model_path) # trusted local repository file only
 model=model_bundle.get('model') if isinstance(model_bundle,dict) else model_bundle
 if model is None or not hasattr(model,'predict'):raise TypeError('Model A artifact does not contain a predictor')
 if isinstance(model_bundle,dict) and model_bundle.get('features') and list(model_bundle['features'])!=features:raise ValueError('Model bundle feature schema mismatch')
 hist=pd.read_csv(hist_path,low_memory=False)
 hist=hist[hist['year'].between(2024,2026)].copy()
 hist['tyre_age']=pd.to_numeric(hist.tyre_age,errors='coerce')
 hist=hist[hist['tyre_age'].between(1,max_age)&hist.compound.isin(['SOFT','MEDIUM','HARD'])].copy()
 hist['ckey']=hist.circuit_short_name.map(ckey)
 hist['date_sort']=pd.to_datetime(hist['session_date_start'],utc=True,errors='coerce')
 hist=hist.sort_values(['date_sort','lap_number'])
 # Use all historical rows for categorical support, but latest 2026-derived features for projection.
 historical=pd.read_csv(race_path,low_memory=False)
 historical=historical[historical['year'].between(2024,2026)].copy()
 historical['race_date']=pd.to_datetime(historical['race_date'],utc=True,errors='coerce')
 historical=historical.sort_values('race_date')
 map_drivers={}
 for did,g in historical.groupby('driver_id'):
  g=g.dropna(subset=['driver_number'])
  if len(g): map_drivers[str(did)]=int(g.iloc[-1]['driver_number'])
 dataset=read_frontend_dataset(front_path)
 candidates=[]; unsupported=[]; reference={}
 for circuit,group in hist.groupby('ckey'):
  latest=group[group.year==group.year.max()]
  reference[circuit]=latest

 def record_missing(rnd,did,reason):unsupported.append({'round':rnd,'driver_id':did,'reason':reason})
 generated=[]
 for circuit in dataset['circuits']:
  rnd=int(circuit['round']);key=ckey(circuit['slug'])
  cf=reference.get(key)
  if cf is None or len(cf)<min_samples:
   for d in dataset['drivers']:record_missing(rnd,d['id'],'No sufficient historical circuit samples')
   continue
  circuit_name=str(cf.circuit_short_name.mode().iloc[0])
  refpace=float(pd.to_numeric(cf.circuit_reference_pace,errors='coerce').median())
  # Forecast inputs: historical medians are assumptions, not observed 2027 weather.
  weather={k:float(pd.to_numeric(cf[k],errors='coerce').median()) for k in ['track_temperature','air_temperature','humidity','rainfall']}
  for d in dataset['drivers']:
   did=d['id']; number=map_drivers.get(did)
   if number is None:record_missing(rnd,did,'Driver number unavailable in historical results');continue
   dg=hist[hist.driver_number.eq(number)]
   if not len(dg):record_missing(rnd,did,'Driver has no model training inputs');continue
   recent=dg.iloc[-1];team=str(recent.team_name)
   # Do not use historical team if 2027 assigned constructor is different: categorical input would be misleading.
   current_team=next((t['name'] for t in dataset['constructors'] if t['id']==d['constructorId']),None)
   team_n=norm(team); current_n=norm(current_team)
   # Name aliases may vary; include simple match but never treat a changed team as supported.
   same_team=(team_n in current_n or current_n in team_n or ('redbull' in team_n and 'redbull' in current_n) or ('sauber' in team_n and 'audi' in current_n))
   if not same_team:record_missing(rnd,did,f'Historical team {team} does not match provisional 2027 team {current_team}');continue
   for compound in ['SOFT','MEDIUM','HARD']:
    support=cf[cf.compound.eq(compound)]
    if len(support)<min_samples:continue
    # Restrict to sequential supported tyre ages, no extrapolation beyond observations.
    for age in range(1,max_age+1):
     at_age=support[support.tyre_age.eq(age)]
     if len(at_age)<min_samples:continue
     age_support_d=dg[dg.compound.eq(compound)&dg.tyre_age.eq(age)]
     if len(age_support_d)<min_samples:continue
     vals={k:recent[k] if k in recent else np.nan for k in features}
     vals.update({'circuit_reference_pace':refpace,'prior_circuit_races':float(pd.to_numeric(cf.prior_circuit_races,errors='coerce').median()),'tyre_age':age,'tyre_age_squared':age*age,'laps_in_stint':age,'soft_age':age if compound=='SOFT' else 0,'medium_age':age if compound=='MEDIUM' else 0,'soft_age_squared':age*age if compound=='SOFT' else 0,'medium_age_squared':age*age if compound=='MEDIUM' else 0,'race_lap':max(2,int(float(pd.to_numeric(cf.race_lap,errors='coerce').median()))),'is_new_regulation_era':1,'era_tyre_age':age,'circuit_short_name':circuit_name,'compound':compound,'driver_number':number,'team_name':team,**weather})
     vals['race_lap_squared']=vals['race_lap']**2
     vals['era_race_lap']=vals['race_lap']
     vals['temperature_difference']=weather['track_temperature']-weather['air_temperature']
     vals['temperature_tyre_interaction']=weather['track_temperature']*age
     # Historical numeric inputs which were not available remain unsupported (no fabricated zero filling).
     missing=[f for f in features if f not in vals or pd.isna(vals[f])]
     if missing:continue
     generated.append((rnd,did,compound,age,vals,min(len(at_age),len(age_support_d)),key))
 if not generated:raise RuntimeError('No supported forecast rows. Verify circuit aliases/driver/team mapping; no fake forecast exported.')
 X=pd.DataFrame([g[4] for g in generated])[features]
 for f in cat: X[f]=X[f].astype(str)
 predictions=np.asarray(model.predict(X),dtype=float)
 if len(predictions)!=len(generated):raise AssertionError('Prediction length mismatch')
 rows=[]
 for g,pred in zip(generated,predictions):
  if not np.isfinite(pred) or not (45<=pred<=200):continue
  rnd,did,compound,age,_,count,key=g
  rows.append(dict(round=rnd,driver_id=did,compound=compound,tyre_age=age,predicted_lap_time=round(float(pred),4),support_n=count,circuit_key=key))
 if not rows:raise RuntimeError('No sensible predictions generated')
 result=dict(schema_version=1,season=2027,status='experimental',model='08e A_clean_absolute',target='absolute lap duration (seconds)',supported_rows=len(rows),requested_rows=len(generated),missing_driver_races=unsupported,assumptions=['Historical median weather, not 2027 weather forecasts','End-of-2026 feature snapshots, not observed 2027 driver/constructor conditions','Fixed historical median race lap, race progression simplified','Tyre age and laps_in_stint approximated in future rows; incomplete feature provenance','Training-support thresholds are heuristic; not independent model calibration','Only historically supported circuit/compound/driver/age combinations are output','2027 regulation and lineup changes can invalidate historical pace','No traffic, pit loss, fuel change, safety cars or tyre allocation modeled'],rows=rows)
 out=root/'web-v2/src/data/lap-2027-experimental.generated.json';out.parent.mkdir(parents=True,exist_ok=True)
 out.write_text(json.dumps(result,ensure_ascii=False,allow_nan=False,separators=(',',':')))
 report=root/'reports/08g';report.mkdir(parents=True,exist_ok=True)
 (report/'integration_summary.json').write_text(json.dumps({k:v for k,v in result.items() if k!='rows'},indent=2))
 print('Exported',len(rows),'supported lap-age predictions to',out)
 print('Coverage: driver/race pairs',len(set((r['round'],r['driver_id']) for r in rows)),'of',len(dataset['circuits'])*len(dataset['drivers']))
 print('Unsupported driver/race pairs:',len(unsupported))
 print('Important: these are experimental scenario estimates, NOT validated 2027 forecasts.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('repo',type=Path);p.add_argument('--min-samples',type=int,default=3);p.add_argument('--max-age',type=int,default=36);a=p.parse_args();main(a.repo,a.min_samples,a.max_age)
