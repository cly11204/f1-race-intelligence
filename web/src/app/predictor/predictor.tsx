'use client';
import { useState } from 'react';
import { Flag, Trophy, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { getTeamColor } from '@/lib/constants';
import type { Race, RacePrediction } from '@/types/forecast';

const historical = [ ['driver_avg_finish','Historical average finish'], ['driver_last5_finish','Last five average finish'], ['driver_circuit_avg_finish','Circuit average finish'], ['driver_circuit_appearances','Circuit appearances'], ['constructor_avg_finish','Constructor average finish'], ['driver_win_rate','Historical win rate'], ['driver_podium_rate','Historical podium rate'], ['driver_dnf_rate','Historical DNF rate'] ] as const;
function formatMetric(key:string, value:unknown) {
  if(typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return key.endsWith('_rate') ? `${(value*100).toFixed(1)}%` : value.toFixed(key.endsWith('appearances') ? 0 : 2);
}
export default function Predictor({races,predictions,initialRace}:{races:Race[];predictions:RacePrediction[];initialRace?:string}) {
  const [raceId,setRaceId]=useState(races.find(r=>r.race_id===initialRace)?.race_id ?? races[0]?.race_id ?? '');
  const [driverId,setDriverId]=useState<string | null>(null);
  const index=races.findIndex(r=>r.race_id===raceId);
  const race=races[index];
  const rows=predictions.filter(r=>String(r.race_id)===raceId).sort((a,b)=>Number(a.predicted_position)-Number(b.predicted_position));
  const selected=rows.find(r=>String(r.driver_id)===driverId) ?? rows[0];
  const teams=new Map<string,{name:string;points:number}>();
  for(const row of rows){const id=row.constructor_id;const old=teams.get(id);teams.set(id,{name:row.team_name,points:(old?.points??0)+Number(row.predicted_points)});}
  const teamRows=Array.from(teams.entries()).sort((a,b)=>b[1].points-a[1].points);
  const maxPoints=Math.max(1,...teamRows.map(([,t])=>t.points));
  function changeRace(id:string){setRaceId(id);setDriverId(null);const url=new URL(window.location.href);url.searchParams.set('race',id);window.history.replaceState(null,'',url.toString());}
  if(!race || !rows.length) return <div className="apex-container py-20">No forecast available for this race.</div>;
  const valid=new Set(rows.map(r=>Number(r.predicted_position))).size===rows.length && rows.every((r,i)=>Number(r.predicted_position)===i+1) && new Set(rows.map(r=>String(r.driver_id))).size===rows.length;
  return <div className="apex-container py-12 md:py-20">
    <p className="eyebrow text-accent">02 / Race intelligence</p>
    <h1 className="mt-4 font-display text-5xl font-bold tracking-tight md:text-7xl">Race predictor<span className="text-accent">.</span></h1>
    <p className="mt-4 max-w-2xl text-muted">Explore the predicted finishing order for every race in the provisional 2027 season.</p>
    <div className="apex-card mt-8 flex flex-wrap items-end gap-3 p-5">
      <div className="min-w-0 flex-1"><label htmlFor="race" className="eyebrow">Select Grand Prix</label><select id="race" value={raceId} onChange={e=>changeRace(e.target.value)} className="mt-2 block w-full rounded-md border border-border bg-background p-3 text-foreground">{races.map(r=><option key={r.race_id} value={r.race_id}>Round {r.round} — {r.circuit_short_name}</option>)}</select></div>
      <button aria-label="Previous race" disabled={index<=0} onClick={()=>changeRace(races[index-1].race_id)} className="rounded-md border border-border p-3 disabled:opacity-30"><ChevronLeft/></button><button aria-label="Next race" disabled={index>=races.length-1} onClick={()=>changeRace(races[index+1].race_id)} className="rounded-md border border-border p-3 disabled:opacity-30"><ChevronRight/></button>
    </div>
    <div className="mt-10 flex items-center gap-3"><Flag className="text-accent"/><div><p className="eyebrow">Round {race.round} / {races.length}</p><h2 className="font-display text-3xl font-bold">{race.circuit_short_name}</h2></div></div>
    {!valid && <p role="alert" className="mt-4 text-accent">Forecast data contains duplicate drivers or invalid positions. Verify the export before interpreting results.</p>}
    <section className="mt-8"><h2 className="font-display text-2xl font-bold">Predicted podium</h2><div className="mt-4 grid gap-3 sm:grid-cols-3">{rows.slice(0,3).map((r,i)=><div key={r.driver_id} className="apex-card overflow-hidden"><div className="h-1" style={{background:getTeamColor(r.constructor_id)}}/><div className="p-5"><div className="flex items-center justify-between"><span className="font-mono text-4xl font-bold">P{r.predicted_position}</span>{i===0&&<Trophy className="text-accent"/>}</div><h3 className="mt-5 font-display text-xl font-bold">{r.full_name}</h3><p className="text-sm text-muted">{r.team_name}</p><p className="mt-4 font-mono">+{r.predicted_points} pts</p></div></div>)}</div></section>
    <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="min-w-0"><h2 className="font-display text-2xl font-bold">Predicted finishing order</h2><p className="mt-2 text-sm text-muted">{rows.length} drivers · Select a driver to inspect historical inputs.</p><div className="apex-card mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-border text-muted"><tr><th className="p-3">Pos</th><th className="p-3">Driver / Team</th><th className="p-3 text-right">Pts</th></tr></thead><tbody>{rows.map(r=><tr key={r.driver_id} className={`border-b border-border last:border-0 ${selected?.driver_id===r.driver_id?'bg-surface-hover':''}`}><td className="p-3 font-mono">{r.predicted_position}</td><td className="p-3"><button onClick={()=>setDriverId(String(r.driver_id))} aria-pressed={selected?.driver_id===r.driver_id} className="flex items-center gap-3 text-left hover:underline"><span className="h-8 w-1 shrink-0 rounded" style={{background:getTeamColor(r.constructor_id)}}/><span><span className="block font-semibold">{r.full_name}</span><span className="block text-xs text-muted">{r.team_name}</span></span></button></td><td className="p-3 text-right font-mono">{r.predicted_points}</td></tr>)}</tbody></table></div></section>
      <aside className="min-w-0 space-y-6"><section className="apex-card p-5"><p className="eyebrow">Driver intelligence</p><h2 className="mt-3 font-display text-2xl font-bold">{selected?.full_name}</h2><p className="text-sm text-muted">{selected?.team_name}</p><dl className="mt-4 space-y-3">{historical.map(([key,label])=><div key={key} className="flex justify-between gap-3 border-b border-border pb-2 text-sm"><dt className="text-muted">{label}</dt><dd className="font-mono">{formatMetric(key,(selected as unknown as Record<string,unknown>)?.[key])}</dd></div>)}</dl><p className="mt-4 text-xs text-muted">Historical model inputs, not causal explanations. — indicates unavailable data.</p></section>
      <section className="apex-card p-5"><h2 className="font-display text-xl font-bold">Constructor race points</h2><div className="mt-5 space-y-4">{teamRows.map(([id,t])=><div key={id}><div className="flex justify-between gap-2 text-sm"><span>{t.name}</span><span className="font-mono">{t.points}</span></div><div className="mt-2 h-2 rounded bg-border"><div className="h-2 rounded" style={{width:`${t.points/maxPoints*100}%`,background:getTeamColor(id)}}/></div></div>)}</div></section></aside>
    </div>
    <div className="mt-10 flex gap-3 rounded-lg border border-border p-4 text-sm text-muted"><Info className="shrink-0 text-accent" size={20}/><p>Experimental preseason forecast using 2024–2026 data. Positions and points are deterministic projections, not probabilities. Calendar and lineup are provisional; qualifying, race incidents and future performance changes may alter actual results.</p></div>
  </div>;
}
