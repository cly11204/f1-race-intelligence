'use client';
import { useMemo, useState } from 'react';
import experimental from '@/data/lap-2027-experimental.generated.json';

type Row = { round:number;driver_id:string;compound:string;tyre_age:number;predicted_lap_time:number;support_n:number;circuit_key:string };
const surface = experimental.rows as Row[];
type Stint = {compound:string;length:number;sum:number};
type Plan = {stops:number;stints:Stint[];total:number};
function optimise(points:Map<string,Map<number,number>>,laps:number,pitLoss:number,stops:1|2):Plan|null {
 const programs=stops===1?[['MEDIUM','HARD'],['HARD','MEDIUM']]:[['MEDIUM','HARD','MEDIUM'],['HARD','MEDIUM','HARD']];
 let best:Plan|null=null;
 for(const seq of programs){
  const lengths=stops===1?Array.from({length:laps-1},(_,i)=>[i+1,laps-i-1]):Array.from({length:laps-2},(_,i)=>i+1).flatMap(a=>Array.from({length:laps-a-1},(_,j)=>[a,j+1,laps-a-j-1]));
  for(const len of lengths){
   const stints:Stint[]=[];let valid=true;
   for(let i=0;i<seq.length;i++){
    const times=points.get(seq[i]);let sum=0;
    for(let age=1;age<=len[i];age++){
     const t=times?.get(age);if(t===undefined){valid=false;break;}sum+=t;
    }
    if(!valid)break;
    stints.push({compound:seq[i],length:len[i],sum});
   }
   if(!valid)continue;
   const total=stints.reduce((s,x)=>s+x.sum,0)+stops*pitLoss;
   if(!best||total<best.total)best={stops,stints,total};
  }
 }
 return best;
}
export function LapTimeModel2027({round,driverId}:{round:number;driverId:string}){
 const [raceLaps,setRaceLaps]=useState(58);
 const [pitLoss,setPitLoss]=useState(22);
 const [compound,setCompound]=useState('MEDIUM');
 const rows=useMemo(()=>surface.filter(r=>r.round===round&&r.driver_id===driverId),[round,driverId]);
 const points=useMemo(()=>{const m=new Map<string,Map<number,number>>();for(const r of rows){if(!m.has(r.compound))m.set(r.compound,new Map());m.get(r.compound)!.set(r.tyre_age,r.predicted_lap_time);}return m;},[rows]);
 const available=[...points.keys()].sort();
 const active=available.includes(compound)?compound:(available[0]??'');
 const curve=[...(points.get(active)?.entries()||[])].sort((a,b)=>a[0]-b[0]);
 const plans=useMemo(()=>[optimise(points,raceLaps,pitLoss,1),optimise(points,raceLaps,pitLoss,2)],[points,raceLaps,pitLoss]);
 const valid=plans.filter((p):p is Plan=>p!==null).sort((a,b)=>a.total-b.total);
 const winner=valid[0];const two=valid[1];
 const lower=curve.length?Math.min(...curve.map(c=>c[1])):0;
 const upper=curve.length?Math.max(...curve.map(c=>c[1])):1;
 const start=curve.length?curve[0][0]:0;const end=curve.length?curve[curve.length-1][0]:1;
 const plot=curve.map(([age,lap],i)=>`${i?'L':'M'}${28+(age-start)/Math.max(1,end-start)*492},${145-((lap-lower)/Math.max(.1,upper-lower))*110}`).join(' ');
 return <div className="border border-line bg-panel p-5">
   <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-mono text-sm font-semibold uppercase tracking-widest text-white">2027 lap-time ML & strategy lab</h3><span className="border border-amber/40 px-2 py-1 font-mono text-[0.65rem] uppercase tracking-widest text-amber">EXPERIMENTAL</span></div>
   <p className="mt-2 text-xs leading-relaxed text-steel">Model 08e A · pre-race scenario with historical feature snapshots and weather assumptions. Data is filtered for observed driver, circuit, compound and tyre-age support. This is separate from the selected race-outcome model.</p>
   {!rows.length?<div className="mt-5 border border-line bg-graphite p-4 text-sm text-amber">No supported 2027 lap-time scenario for this driver and circuit. We do not extrapolate unseen combinations. Try another driver or race.</div>:<>
     <div className="mt-5 grid gap-4 lg:grid-cols-2">
       <div className="border border-line p-4">
         <div className="flex flex-wrap items-center justify-between gap-3"><p className="label">Model-estimated lap duration</p><select aria-label="Select tyre compound" className="border border-line bg-graphite px-3 py-2 text-xs text-white" value={active} onChange={e=>setCompound(e.target.value)}>{available.map(x=><option value={x} key={x}>{x}</option>)}</select></div>
         <svg className="mt-4 w-full" viewBox="0 0 550 180" role="img" aria-label={`Model-estimated lap time by tyre age for ${active}`}>
           {[35,90,145].map(y=><line key={y} x1={28} x2={520} y1={y} y2={y} stroke="#3c424c" strokeDasharray="4 5"/>)}
           <path d={plot} fill="none" stroke="#ffb000" strokeWidth={2.5}/>
           <text x="28" y="16" fill="#8a9099" fontSize="11">{upper.toFixed(2)} s</text><text x="28" y="165" fill="#8a9099" fontSize="11">{lower.toFixed(2)} s</text><text x="520" y="165" fill="#8a9099" textAnchor="end" fontSize="11">Tyre age {end}</text>
         </svg>
         <p className="mt-3 text-xs text-steel">{curve.length} supported age points · fixed reference race lap · historical median weather. A curve is not a measured degradation law.</p>
       </div>
       <div className="border border-line p-4">
         <p className="label">ML-driven pit strategy comparison</p>
         <div className="mt-4 grid grid-cols-2 gap-3"><label className="text-xs text-steel">Race laps<input className="mt-2 block w-full border border-line bg-graphite p-2 font-mono text-white" type="number" min={3} max={100} value={raceLaps} onChange={e=>setRaceLaps(Math.max(3,Math.min(100,Number(e.target.value)||3)))}/></label><label className="text-xs text-steel">Pit loss, sec/stop<input className="mt-2 block w-full border border-line bg-graphite p-2 font-mono text-white" type="number" min={0} max={90} step="0.5" value={pitLoss} onChange={e=>setPitLoss(Math.max(0,Math.min(90,Number(e.target.value)||0)))}/></label></div>
         <div className="mt-5 space-y-3">{([1,2] as const).map((stops)=>{const p=plans[stops-1];return <div key={stops} className="border-t border-line pt-3"><div className="flex justify-between gap-2 text-sm"><span>{stops}-stop · minimum among supported stints</span><span className="font-mono text-white">{p?`${p.total.toFixed(1)} s`:'Insufficient support'}</span></div>{p&&<p className="mt-1 text-xs text-steel">{p.stints.map(s=>`${s.compound[0]} ${s.length} laps`).join(' → ')}</p>}</div>})}</div>
         {valid.length===2&&winner&&two?<p className="mt-4 text-xs text-amber">Under these assumptions, {winner.stops}-stop is faster by {(two.total-winner.total).toFixed(1)} seconds.</p>:<p className="mt-4 text-xs text-amber">No complete comparison available. One or both strategies exceed observed support for consecutive tyre ages.</p>}
       </div>
     </div>
   </>}
   <p className="mt-4 text-xs leading-relaxed text-amber">Research demonstration only. Not race-ready or calibrated. No 2027 weather observations, fuel/traffic/safety-car effects, measured pit losses, tyre availability, or pit-rule validation. A fixed historical reference race lap is used for each tyre-age prediction; totals are hypothetical and should not be treated as realistic elapsed race times.</p>
 </div>;
}
