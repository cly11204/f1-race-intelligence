'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { HistoricalLapEvidence } from './HistoricalLapEvidence';
import { useModel, useData } from '@/data/ModelProvider';

const clamp = (n:number,min:number,max:number) => Math.max(min,Math.min(max,Number.isFinite(n)?n:min));
const pct = (n:number) => `${(100*n).toFixed(1)}%`;

function Card({heading,subtitle,children}:{heading:string;subtitle:string;children:React.ReactNode}){
  return <div className="border border-line bg-panel p-5"><h3 className="font-mono text-sm font-semibold uppercase tracking-widest text-white">{heading}</h3><p className="mt-2 text-xs leading-relaxed text-steel">{subtitle}</p><div className="mt-5">{children}</div></div>;
}
function Bar({label,value}:{label:string;value:number}){
  return <div className="mb-4"><div className="mb-2 flex justify-between gap-4 text-xs"><span className="text-ivory">{label}</span><span className="font-mono text-white">{pct(value)}</span></div><div className="h-2 bg-white/10"><div className="h-2 bg-red" style={{width:`${clamp(value*100,0,100)}%`}} /></div></div>;
}
function NumberField({label,value,set,min,max,step=1}:{label:string;value:number;set:(v:number)=>void;min:number;max:number;step?:number}){
 return <label className="block text-xs text-steel">{label}<input type="number" min={min} max={max} step={step} value={value} onChange={e=>set(clamp(Number(e.target.value),min,max))} className="mt-2 block w-full border border-line bg-graphite px-3 py-2 font-mono text-sm text-white" /></label>;
}
function estimate(laps:number, stops:1|2, baseline:number, pitLoss:number, mediumDeg:number, hardDeg:number, hardOffset:number){
  const splits=stops===1?[Math.floor(laps/2),laps-Math.floor(laps/2)]:[Math.floor(laps/3),Math.floor(laps/3),laps-2*Math.floor(laps/3)];
  // Simplified independent stints. Pace = base + compound offset + degradation * tyre age.
  const compounds=stops===1?['M','H']:['M','H','M'];
  return splits.reduce((total,count,i)=>total + count*(baseline+(compounds[i]==='H'?hardOffset:0)) + (compounds[i]==='H'?hardDeg:mediumDeg)*count*(count-1)/2,0)+stops*pitLoss;
}
export function RaceIntelligence({round,driverId}:{round:number;driverId:string}){
 const {data,getDriver,getForecast}=useData();
 const {isScenario,model}=useModel();
 const [laps,setLaps]=useState(58);
 const [base,setBase]=useState(90);
 const [pit,setPit]=useState(22);
 const [mediumDeg,setMediumDeg]=useState(.08);
 const [hardDeg,setHardDeg]=useState(.045);
 const [hardOffset,setHardOffset]=useState(.6);
 const forecast=getForecast(round);
 const driver=getDriver(driverId);
 const selected=forecast.predictions.find(p=>p.driverId===driverId);
 const top=useMemo(()=>[...forecast.predictions].filter(p=>p.winFrequency!=null).sort((a,b)=>(b.winFrequency??0)-(a.winFrequency??0)).slice(0,5),[forecast]);
 const one=estimate(laps,1,base,pit,mediumDeg,hardDeg,hardOffset);
 const two=estimate(laps,2,base,pit,mediumDeg,hardDeg,hardOffset);
 const faster=one<=two?'1-stop':'2-stop';
 const difference=Math.abs(one-two);
 return <div className="grid gap-3 p-4 lg:grid-cols-3">
   <Card heading="Race outcome uncertainty" subtitle="Derived directly from Notebook 13 experimental simulations; not calibrated probabilities.">
     {isScenario && selected?.winFrequency!=null ? <>
       <p className="mb-4 text-xs text-white">Selected driver: <strong>{driver?.firstName} {driver?.lastName}</strong></p>
       <Bar label="Win frequency" value={selected.winFrequency}/>
       <Bar label="Podium frequency" value={selected.podiumFrequency??0}/>
       <p className="text-xs text-steel">Mean simulated finish: <span className="font-mono text-white">{selected.expectedFinish?.toFixed(2)??'—'}</span></p>
       <div className="mt-5 border-t border-line pt-4"><p className="label mb-3">Top simulated win frequencies · this race</p>{top.map(p=><div key={p.driverId} className="mb-2 flex justify-between gap-3 text-xs"><span className="text-ivory">{getDriver(p.driverId)?.code??p.driverId}</span><span className="font-mono text-white">{pct(p.winFrequency??0)}</span></div>)}</div>
     </> : <p className="text-sm text-steel">The original historical baseline is a deterministic forecast without simulation frequencies. Select Recent-context Ridge or Random Forest in the navigation to explore experimental uncertainty.</p>}
     <Link href="/methodology#model-lab" className="mt-5 inline-block text-xs text-amber underline">See methodology and model limitations</Link>
   </Card>
   <Card heading="Tyre strategy what-if" subtitle="Illustrative 1-stop vs 2-stop race-time calculator using your assumptions. Not a trained ML strategy prediction.">
     <div className="grid grid-cols-2 gap-3"><NumberField label="Race laps" value={laps} set={setLaps} min={3} max={100}/><NumberField label="Base lap (sec)" value={base} set={setBase} min={40} max={200} step={.1}/><NumberField label="Pit loss (sec/stop)" value={pit} set={setPit} min={0} max={90} step={.1}/><NumberField label="Hard tyre offset (sec/lap)" value={hardOffset} set={setHardOffset} min={-5} max={5} step={.01}/><NumberField label="Medium degradation (sec/lap age)" value={mediumDeg} set={setMediumDeg} min={0} max={2} step={.005}/><NumberField label="Hard degradation (sec/lap age)" value={hardDeg} set={setHardDeg} min={0} max={2} step={.005}/></div>
     <div className="mt-5 border-t border-line pt-4 text-sm"><div className="flex justify-between py-1"><span>1-stop · M → H</span><span className="font-mono">{one.toFixed(1)}s</span></div><div className="flex justify-between py-1"><span>2-stop · M → H → M</span><span className="font-mono">{two.toFixed(1)}s</span></div><p className="mt-3 text-xs text-amber">Illustrative faster scenario: {faster} by {difference.toFixed(1)}s</p></div>
     <p className="mt-4 text-xs leading-relaxed text-steel">Assumes evenly divided stints, fresh tyres each stint, linear tyre degradation and constant fuel/track effects. No traffic, safety cars, tyre restrictions, qualifying or weather. Results are not race-specific recommendations.</p>
   </Card>
   <Card heading="Lap-time ML integration" subtitle="Not yet connected to race-specific model inference.">
     <span className="inline-block border border-line px-2 py-1 font-mono text-[0.65rem] uppercase tracking-widest text-steel">Model integration pending</span>
     <p className="mt-4 text-sm leading-relaxed text-ivory">Your lap-time modeling research is separate from the 2027 race-outcome model. The website needs a verified exported model or precomputed lap-time predictions, input feature schema, and circuit/tyre mapping before it can show ML lap-time forecasts.</p>
     <p className="mt-4 text-xs leading-relaxed text-steel">Once connected, its predicted lap-time and degradation curves can replace the manually entered assumptions in the strategy calculator above.</p>
   </Card>
   <div className="lg:col-span-3"><HistoricalLapEvidence circuitName={data.circuits.find(c=>c.round===round)?.locality||''} /></div>
   <p className="lg:col-span-3 text-xs leading-relaxed text-steel">Active race model: {model}. The uncertainty panel updates with the global model and selected race/driver. Strategy assumptions are independent of model selection until lap-time inference is integrated.</p>
 </div>;
}
