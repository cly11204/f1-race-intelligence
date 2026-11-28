"use client";
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { data as baseline, makeView } from '@/data';
import type { SeasonDataset, RacePrediction } from '@/data';
import experimental from '@/data/model-lab.generated.json';

type Row = Record<string, unknown>;
type ModelKey = 'baseline' | 'V2 recent-context Ridge' | 'V2 recent-context RF';
const allowed: ModelKey[] = ['baseline', 'V2 recent-context Ridge', 'V2 recent-context RF'];
export const MODEL_OPTIONS = [
 {id:'baseline', label:'Historical RF · original forecast'},
 {id:'V2 recent-context Ridge', label:'Recent-context Ridge · simulated'},
 {id:'V2 recent-context RF', label:'Recent-context RF · simulated'},
] as const;
const modelRows = (experimental.race_scenarios as Row[]);
const driverRows = (experimental.driver_championship_scenarios as Row[]);
const teamRows = (experimental.constructor_championship_scenarios as Row[]);
const rowNumber = (row:Row,k:string)=>Number(row[k]??0);

function scenarioDataset(model: ModelKey): SeasonDataset {
 if(model==='baseline') return baseline;
 const forecasts = baseline.forecasts.map((race)=>{
  const rows=modelRows.filter(r=>r.model===model && Number(r.round)===race.round);
  if(rows.length!==baseline.drivers.length) throw new Error(`Missing ${model} rows for round ${race.round}`);
  const ordered=[...rows].sort((a,b)=>rowNumber(a,'expected_finish')-rowNumber(b,'expected_finish') || String(a.driver_id).localeCompare(String(b.driver_id)));
  const predictions:RacePrediction[]=ordered.map((row,i)=>({
   driverId:String(row.driver_id),
   predictedPosition:i+1,
   predictedPoints:rowNumber(row,'expected_points'),
   winFrequency:rowNumber(row,'win_frequency'),
   podiumFrequency:rowNumber(row,'podium_frequency'),
   expectedFinish:rowNumber(row,'expected_finish'),
  }));
  return {...race, predictions};
 });
 return {...baseline, forecasts, model:{...baseline.model,name:model,algorithm:model.includes('Ridge')?'Ridge regression':'Random Forest'}};
}
const datasets:Object & Record<ModelKey, SeasonDataset>={
 baseline,
 'V2 recent-context Ridge':scenarioDataset('V2 recent-context Ridge'),
 'V2 recent-context RF':scenarioDataset('V2 recent-context RF'),
};
const context=createContext<{
 model:ModelKey;
 setModel:(x:ModelKey)=>void;
 view:ReturnType<typeof makeView>;
 isScenario:boolean;
 driverScenarios:Row[];
 constructorScenarios:Row[];
}|null>(null);
export function ModelProvider({children}:{children:React.ReactNode}){
 const [model,setRaw]=useState<ModelKey>('V2 recent-context RF');
 useEffect(()=>{
  try {const s=localStorage.getItem('apex:selected-model');if(allowed.includes(s as ModelKey))setRaw(s as ModelKey);}catch{}
 },[]);
 const setModel=(m:ModelKey)=>{setRaw(m);try{localStorage.setItem('apex:selected-model',m);}catch{}};
 const view=useMemo(()=>makeView(datasets[model]),[model]);
 const v=useMemo(()=>({model,setModel,view,isScenario:model!=='baseline',driverScenarios:driverRows.filter(r=>r.model===model),constructorScenarios:teamRows.filter(r=>r.model===model)}),[model,view]);
 return <context.Provider value={v}>{children}</context.Provider>;
}
export function useModel(){const v=useContext(context);if(!v)throw new Error('Missing ModelProvider');return v;}
export function useData(){return useModel().view;}
