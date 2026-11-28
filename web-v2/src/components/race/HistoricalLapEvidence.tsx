'use client';
import { useMemo, useState } from 'react';
import history from '@/data/lap-evidence.generated.json';

type Sample = { circuit:string; compound:string; tyre_age:number; n:number; actual:number; predicted:number; mae:number; split:string };
type Circuit = { name:string; counts:Record<string,number>; samples:Sample[] };
const circuits = history.circuits as Circuit[];
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const alias:Record<string,string>={melbourne:'melbourne',suzuka:'suzuka',shanghai:'shanghai',monza:'monza',silverstone:'silverstone',spa:'spa',barcelona:'barcelona',montreal:'montreal',saopaulo:'saopaulo',interlagos:'saopaulo',austin:'austin',abudhabi:'yasmarina',yasmarina:'yasmarina',bahrain:'bahrain',jeddah:'jeddah',miami:'miami',monaco:'monaco',spielberg:'spielberg',hungaroring:'hungaroring',budapest:'hungaroring',zandvoort:'zandvoort',baku:'baku',lusail:'lusail',qatar:'lusail',lasvegas:'lasvegas',mexicocity:'mexicocity'};
function locate(name:string){const key=alias[slug(name)]||slug(name);return circuits.find(c=>slug(c.name)===key || slug(c.name).includes(key) || key.includes(slug(c.name)));}
const ink:Record<string,string>={SOFT:'#e10600',MEDIUM:'#ffb000',HARD:'#eeeeee',INTERMEDIATE:'#19d27c',WET:'#4fa6ff'};
function Curve({data,compound}:{data:Sample[];compound:string}){
 const rows=data.filter(d=>d.compound===compound).sort((a,b)=>a.tyre_age-b.tyre_age);
 if(rows.length<2)return <p className="text-xs text-steel">Not enough observations for a curve.</p>;
 const w=540,h=190,p=30;const minAge=rows[0].tyre_age,maxAge=rows[rows.length-1].tyre_age;
 const values=rows.flatMap(r=>[r.actual,r.predicted]);const min=Math.min(...values)-.4,max=Math.max(...values)+.4;
 const x=(a:number)=>p+(a-minAge)/(Math.max(1,maxAge-minAge))*(w-p*2);
 const y=(v:number)=>h-p-(v-min)/(max-min)*(h-p*2);
 const path=(key:'actual'|'predicted')=>rows.map((r,i)=>(i?'L':'M')+x(r.tyre_age).toFixed(1)+' '+y(r[key]).toFixed(1)).join(' ');
 return <div><svg className="w-full" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Historical actual versus predicted lap times for ${compound} tyres`}>
 {[0,1,2,3].map(i=><g key={i}><line x1={p} x2={w-p} y1={p+i*(h-2*p)/3} y2={p+i*(h-2*p)/3} stroke="#3a3d42" strokeDasharray="3 5"/><text x="1" y={p+i*(h-2*p)/3+3} fill="#8a9099" fontSize="10">{(max-i*(max-min)/3).toFixed(1)}</text></g>)}
 <path d={path('actual')} fill="none" stroke="#f2efe8" strokeWidth="2"/><path d={path('predicted')} fill="none" stroke={ink[compound]||'#ffb000'} strokeWidth="2.5" strokeDasharray="6 4"/>
 <text x={p} y={h-4} fill="#8a9099" fontSize="11">Tyre age {minAge} laps</text><text x={w-p} y={h-4} textAnchor="end" fill="#8a9099" fontSize="11">{maxAge} laps</text></svg>
 <div className="flex gap-5 text-xs text-steel"><span><i className="mr-2 inline-block h-0.5 w-4 bg-white"/>Observed 2026</span><span><i className="mr-2 inline-block h-0.5 w-4" style={{background:ink[compound]||'#ffb000'}}/>Predicted 2026</span></div></div>;
}
export function HistoricalLapEvidence({circuitName}:{circuitName:string}){
 const [split,setSplit]=useState<'test'|'validation'>('test');
 const [compound,setCompound]=useState('MEDIUM');
 const selected=useMemo(()=>locate(circuitName),[circuitName]);
 const usable=selected?.samples.filter(s=>s.split===split)||[];
 const available=[...new Set(usable.map(s=>s.compound))];
 const active=available.includes(compound)?compound:(available[0]||'');
 const rows=usable.filter(s=>s.compound===active);
 const total=rows.reduce((n,r)=>n+r.n,0);
 const weighted=total?rows.reduce((n,r)=>n+r.mae*r.n,0)/total:null;
 return <div className="border border-line bg-panel p-5">
   <p className="font-mono text-xs tracking-widest text-amber">HISTORICAL ML EVIDENCE · 2026</p>
   <h3 className="mt-2 text-xl font-semibold text-white">Lap-time model validation</h3>
   <p className="mt-2 text-xs leading-relaxed text-steel">Observed vs predicted lap times from Notebook 08e. Grouped by circuit, tyre age and compound. This is retrospective model evaluation—not a 2027 forecast or a validated tyre-degradation simulation.</p>
   <div className="mt-4 flex flex-wrap items-center gap-3"><label className="text-xs text-steel">Dataset split <select value={split} onChange={e=>setSplit(e.target.value as 'test'|'validation')} className="ml-2 border border-line bg-graphite p-2 text-white"><option value="test">Test (historical)</option><option value="validation">Validation (historical)</option></select></label>
   {available.length>0&&<label className="text-xs text-steel">Compound <select value={active} onChange={e=>setCompound(e.target.value)} className="ml-2 border border-line bg-graphite p-2 text-white">{available.map(c=><option key={c} value={c}>{c}</option>)}</select></label>}</div>
   {!selected?<p className="mt-5 border border-line p-4 text-sm text-steel">No 2026 validation samples for {circuitName}. Try another circuit; availability is based on historical test and validation coverage.</p>:!usable.length?<p className="mt-5 text-sm text-steel">No {split} lap samples at {selected.name}; try the other split.</p>:<><p className="mt-4 text-xs text-steel">Circuit: {selected.name} · {total} observations in the selected compound/age groups · Mean absolute error {weighted==null?'—':weighted.toFixed(2)+'s'} (group-weighted)</p><div className="mt-5"><Curve data={rows} compound={active}/></div></>}
   <p className="mt-4 text-xs leading-relaxed text-amber">Model A is experimental. Some test races were previously inspected and data quality filters were heuristic; these charts cannot establish out-of-sample 2027 accuracy. Strategy recommendations still use manual what-if assumptions.</p>
 </div>;
}
