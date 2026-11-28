import csv,json,re,sys
from pathlib import Path
root=Path(sys.argv[1]).expanduser().resolve(); app=Path(__file__).resolve().parents[1]
def locate(name):
 for folder in ['data/forecasts','reports/10','web/public/data','public/data']:
  p=root/folder/name
  if p.is_file(): return p
 raise SystemExit(f'Missing {name} under {root}')
def load(name): return json.loads(locate(name).read_text())
def csvrows(name):
 with locate(name).open() as f:return list(csv.DictReader(f))
rows=load('race_predictions_2027.json'); meta=load('forecast_metadata.json'); ds=load('driver_standings_2027.json'); cs=load('constructor_standings_2027.json')
assert rows and ds and cs
circuits=json.loads((app/'src/data/circuits.generated.ts').read_text().split('= [',1)[1].rsplit('];',1)[0].join(['[',']']))
def norm(s):return re.sub('[^a-z0-9]','',str(s).lower())
alias={'bahrain':'sakhir','australia':'melbourne','china':'shanghai','japan':'suzuka','saudiarabia':'jeddah','canada':'montreal','austria':'spielberg','greatbritain':'silverstone','hungary':'budapest','belgium':'spa','netherlands':'zandvoort','italy':'monza','azerbaijan':'baku','usa':'austin','unitedstates':'austin','mexico':'mexicocity','brazil':'saopaulo','interlagos':'saopaulo','qatar':'lusail','abudhabi':'yasmarina','imola':'imola','catalunya':'barcelona','montecarlo':'monaco'}
colors={'redbull':'#4779FF','mercedes':'#00A19B','ferrari':'#E80020','mclaren':'#FF8000','astonmartin':'#229971','alpine':'#FF87BC','williams':'#64C4FF','haas':'#B6BABD','racingbulls':'#6692FF','audi':'#C5C5C5','cadillac':'#D4B77A','sauber':'#52E252'}
teams={};drivers={}; forecasts=[]; tracks=[]
for r in rows:
 t=str(r['constructor_id']); d=str(r['driver_id']); name=r['team_name']; color=next((v for k,v in colors.items() if k in norm(name)), '#8A9099'); teams[t]=dict(id=t,name=name,shortName=name,base='Not connected',color=color,accent='#14171C',ink='#FFFFFF'); parts=r['full_name'].split(' ',1); driver=dict(id=d,code=parts[-1][:3].upper(),firstName=parts[0],lastName=parts[-1] if len(parts)>1 else '',number=0,nationality='Not connected',constructorId=t)
 if d in drivers and drivers[d]['constructorId']!=t:raise SystemExit('Changing team assignments not supported by prototype')
 drivers[d]=driver
for rnd in sorted({int(r['round']) for r in rows}):
 rr=sorted([r for r in rows if int(r['round'])==rnd],key=lambda r:r['predicted_position']); assert rnd==len(forecasts)+1 and {str(r['driver_id']) for r in rr}==set(drivers) and len(rr)==len(drivers); assert [r['predicted_position'] for r in rr]==list(range(1,len(rr)+1)); assert sum(r['predicted_points'] for r in rr)==101
 r=rr[0]; name=r['circuit_short_name']; key=norm(name); key=alias.get(key,key); match=next((c for c in circuits if key in [norm(c['slug']),norm(c['locality']),norm(c['circuit'])]),None)
 track=dict(match) if match else dict(slug=str(r.get('circuit_key',name)),grandPrix=name,circuit=name,locality=name,country='Not connected',type='permanent',lengthM=0,firstGp=0,path='',start=[0,0]); track['round']=rnd; tracks.append(track)
 forecasts.append(dict(round=rnd,status='preseason-simulation',predictions=[dict(driverId=str(x['driver_id']),predictedPosition=x['predicted_position'],predictedPoints=x['predicted_points'],inputs={k:x.get(k) for k in ['driver_avg_finish','driver_last5_finish','driver_circuit_avg_finish','driver_win_rate','driver_podium_rate','driver_dnf_rate']}) for x in rr]))
for d in drivers.values():assert sum(x['constructorId']==d['constructorId'] for x in drivers.values())==2,'Expected two drivers per team'
for s in ds:assert sum(p['predictedPoints'] for f in forecasts for p in f['predictions'] if p['driverId']==str(s['driver_id']))==s['projected_points']
for s in cs:assert sum(p['predictedPoints'] for f in forecasts for p in f['predictions'] if drivers[p['driverId']]['constructorId']==str(s['constructor_id']))==s['projected_points']
name=meta.get('model','Random Forest'); reg=csvrows('model_comparison.csv'); race=csvrows('race_model_comparison.csv'); a=next(x for x in reg if x['model']==name); b=next(x for x in race if x['model']==name)
def metric(label,row,key,note,suffix=''):
 v=row.get(key); return dict(label=label,value=f'{float(v):.3f}{suffix}' if v not in (None,'') else None,note=note)
eval=[metric('Regression MAE',a,'mae','Raw score error'),metric('Finishing-order MAE',b,'position_mae','Ranked grid error'),metric('Rank correlation',b,'rank_correlation','Spearman correlation'),metric('Winner accuracy',b,'winner_accuracy','Correct winners','%'),metric('Podium overlap',b,'podium_accuracy','Mean correct podium share','%')]
eval += [metric(x['model']+' MAE',x,'mae','2026 model comparison') for x in reg]
for k in ['historical_races','training_observations','feature_count']:eval.append(dict(label=k.replace('_',' ').title(),value=str(meta[k]) if k in meta else None,note='Forecast metadata'))
features=[k for k in rows[0] if k in ['driver_avg_finish','driver_win_rate','driver_podium_rate','driver_avg_points','driver_last5_finish','driver_last10_finish','constructor_avg_finish','constructor_avg_points','constructor_podium_rate','driver_circuit_avg_finish','constructor_circuit_avg_finish','driver_circuit_appearances','driver_dnf_rate','constructor_dnf_rate','driver_median_relative_pace']]
result=dict(season=2027,provenance='forecast',constructors=list(teams.values()),drivers=list(drivers.values()),circuits=tracks,forecasts=forecasts,history=[],model=dict(name=name,algorithm=name,trainingSeasons='2024–2026 history',target='Finishing position',features=[dict(feature=k,group='circuit' if 'circuit' in k else 'constructor' if k.startswith('constructor') else 'driver',importance=0) for k in features],evaluation=eval))
(app/'src/data/forecast.generated.ts').write_text('import type { SeasonDataset } from "./types";\nexport const FORECAST_DATASET: SeasonDataset = '+json.dumps(result,ensure_ascii=False,allow_nan=False)+';\n')
print(f'Connected {len(forecasts)} races, {len(drivers)} drivers, {len(rows)} predictions. Unmapped circuits: '+', '.join(t['locality'] for t in tracks if not t['path']))
