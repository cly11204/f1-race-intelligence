import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve('public/data');
const errors=[];
const check=(ok,msg)=>{if(!ok)errors.push(msg)};
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name+'.json'),'utf8'));
const points=[25,18,15,12,10,8,6,4,2,1];
const group=(rows,key)=>{const m=new Map();for(const r of rows){const k=String(r[key]);if(!m.has(k))m.set(k,[]);m.get(k).push(r)}return m};
const sum=(rows,key)=>rows.reduce((s,r)=>s+r[key],0);
try {
 const meta=read('forecast_metadata'), rows=read('race_predictions_2027'), drivers=read('driver_standings_2027'), teams=read('constructor_standings_2027'), winners=read('race_winners_2027'), podiums=read('race_podiums_2027');
 for(const [name,data] of Object.entries({rows,drivers,teams,winners,podiums}))if(!Array.isArray(data)||!data.length)throw Error(`${name}: expected nonempty array`);
 const races=group(rows,'race_id');
 check(meta.forecast_year===2027,'Forecast year must be 2027');
 check(rows.length===meta.forecast_observations,'Metadata observation count mismatch');
 check(races.size===meta.forecast_races,'Metadata race count mismatch');
 check(drivers.length===meta.forecast_drivers,'Metadata driver count mismatch');
 check(new Set([...races.values()].map(g=>g[0].round)).size===races.size,'Duplicate race rounds');
 for(const [id,g] of races){
  const sorted=[...g].sort((a,b)=>a.predicted_position-b.predicted_position);
  check(g.length===meta.forecast_drivers,`${id}: grid size mismatch`);
  check(new Set(g.map(r=>String(r.driver_id))).size===g.length,`${id}: duplicate driver`);
  check(g.every(r=>r.race_id!=null&&r.driver_id!=null&&r.constructor_id!=null&&r.full_name&&r.team_name&&Number.isFinite(r.predicted_score)),`${id}: missing identity or score`);
  check(sorted.every((r,i)=>r.predicted_position===i+1&&r.predicted_points===(points[i]??0)),`${id}: invalid ranks or points`);
  check(sum(g,'predicted_points')===101,`${id}: points must sum to 101`);
  const w=winners.filter(r=>r.round===g[0].round), p=podiums.filter(r=>r.round===g[0].round);
  check(w.length===1&&w[0].full_name===sorted[0].full_name,`${id}: winner export mismatch`);
  check(p.length===1&&p[0].winner===sorted[0].full_name&&p[0].second===sorted[1]?.full_name&&p[0].third===sorted[2]?.full_name,`${id}: podium export mismatch`);
 }
 check(winners.length===races.size&&podiums.length===races.size,'Winner/podium count mismatch');
 for(const [standings,key] of [[drivers,'driver_id'],[teams,'constructor_id']]){
  const groups=group(rows,key), sorted=[...standings].sort((a,b)=>a.rank-b.rank);
  check(groups.size===standings.length&&new Set(standings.map(r=>String(r[key]))).size===standings.length,`${key}: standings coverage mismatch`);
  sorted.forEach((r,i)=>{const g=groups.get(String(r[key]))??[];check(g.length>0&&r.rank===i+1&&(!i||sorted[i-1].projected_points>=r.projected_points),`${key}: invalid rank ${r[key]}`);check(r.projected_points===sum(g,'predicted_points')&&r.projected_wins===g.filter(x=>x.predicted_position===1).length&&r.projected_podiums===g.filter(x=>x.predicted_position<=3).length,`${key}: totals mismatch ${r[key]}`)});
 }
 for(const name of ['model_comparison.csv','race_model_comparison.csv'])check(fs.readFileSync(path.join(root,name),'utf8').trim().split(/\r?\n/).length>1,`${name}: missing rows`);
 if(errors.length){console.error(errors.join('\n'));process.exitCode=1}else console.log(`PASS: ${races.size} races, ${drivers.length} drivers, ${teams.length} constructors, ${rows.length} predictions.`);
}catch(e){console.error('Validation failed:',e.message);process.exitCode=1}
