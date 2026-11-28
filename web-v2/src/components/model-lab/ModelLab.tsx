'use client';
import { useModel } from '@/data/ModelProvider';
import { useMemo, useState } from 'react';
import data from '@/data/model-lab.generated.json';

type Row = { [key: string]: string | number | boolean | null | undefined };
const comparison = data.model_comparison_2026 as Row[];
const races = data.race_scenarios as Row[];
const drivers = data.driver_championship_scenarios as Row[];
const constructors = data.constructor_championship_scenarios as Row[];
const models = data.models_simulated as string[];
const pct = (v: unknown) => `${(Number(v ?? 0) * 100).toFixed(1)}%`;
const num = (v: unknown, decimals = 2) => Number(v ?? 0).toFixed(decimals);
const clean = (name: unknown) => String(name ?? '').replace(/_/g, ' ').replace(/\b\w/g, m => m.toUpperCase());

function ProbabilityBar({ value, color = '#e10600' }: { value: number; color?: string }) {
  return <div className="h-2 w-full bg-white/10"><div className="h-full transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, value * 100))}%`, background: color }} /></div>;
}
export function ModelLab({ embedded = false }: { embedded?: boolean }) {
  const { model: globalModel, setModel: setGlobalModel } = useModel();
  const [model, setModel] = useState(models.includes(globalModel) ? globalModel : models[0] ?? '');
  const [round, setRound] = useState(1);
  const [tab, setTab] = useState<'race'|'drivers'|'teams'>('race');
  const rounds = useMemo(() => Array.from(new Set(races.map(r => Number(r.round)))).sort((a,b)=>a-b), []);
  const raceRows = useMemo(() => races.filter(r => r.model === model && Number(r.round) === round).sort((a,b)=>Number(b.win_frequency)-Number(a.win_frequency)), [model, round]);
  const driverRows = useMemo(() => drivers.filter(r => r.model === model).sort((a,b)=>Number(b.championship_frequency)-Number(a.championship_frequency)), [model]);
  const teamRows = useMemo(() => constructors.filter(r => r.model === model).sort((a,b)=>Number(b.championship_frequency)-Number(a.championship_frequency)), [model]);
  const chartRows = tab === 'race' ? raceRows : tab === 'drivers' ? driverRows : teamRows;
  const probKey = tab === 'race' ? 'win_frequency' : 'championship_frequency';
  const names = tab === 'race' || tab === 'drivers' ? 'full_name' : 'constructor_id';
  return (
    <main id={embedded ? "model-lab" : undefined} className={embedded ? "scroll-mt-20 border-t border-line bg-carbon pb-24 pt-16 text-white md:pt-24" : "min-h-screen bg-carbon text-white pt-28 pb-24"}>
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <p className="label text-red">APEX / RESEARCH AND DEVELOPMENT / 2027</p>
        <h1 className="display mt-6 text-6xl md:text-8xl">MODEL <span className="text-red">LAB.</span></h1>
        <p className="mt-6 max-w-3xl text-steel leading-relaxed">Compare four forecasting approaches against 2026 race results, then explore provisional 2027 simulated race and championship outcomes from two context-aware models.</p>
        <div className="mt-6 border-l-2 border-amber bg-amber/5 p-4 text-sm text-ivory leading-relaxed">
          <strong className="block mb-2 text-amber">EXPERIMENTAL — NOT CALIBRATED WIN ODDS</strong>
          Development-period residual resampling, not independent validation. No explicit retirement, weather, qualifying, or shared team-error simulation. Provisional calendar and lineup; 2027 features frozen at end of available 2026 data.
        </div>
        <section className="mt-14">
          <p className="label">01 / DEVELOPMENT-PERIOD MODEL COMPARISON</p>
          <h2 className="display mt-4 text-4xl">WHICH MODEL PERFORMED BETTER?</h2>
          <p className="mt-3 text-sm text-steel">2026 was used during model selection. Lower position MAE is better; higher correlation, winner accuracy and podium overlap are better. These are not independent test metrics.</p>
          <div className="mt-6 overflow-x-auto border border-line">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-graphite font-mono text-xs uppercase tracking-widest text-steel"><tr>{['Model','Position MAE ↓','Rank correlation ↑','Winner accuracy ↑','Podium overlap ↑'].map(x=><th className="p-4" key={x}>{x}</th>)}</tr></thead>
              <tbody>{comparison.map((r,i)=><tr key={String(r.model)} className={`border-t border-line ${i%2?'bg-panel':''}`}><td className="p-4 font-semibold">{String(r.model)}</td><td className="p-4 font-mono">{num(r.position_mae,3)}</td><td className="p-4 font-mono">{num(r.rank_correlation,3)}</td><td className="p-4 font-mono">{pct(r.winner_accuracy)}</td><td className="p-4 font-mono">{pct(r.podium_overlap)}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
        <section className="mt-16">
          <p className="label">02 / PROVISIONAL 2027 EXPERIMENTS</p>
          <h2 className="display mt-4 text-4xl">EXPLORE THE SCENARIOS.</h2>
          <div className="mt-6 flex flex-wrap items-end gap-4">
            <label className="text-xs font-mono uppercase tracking-widest text-steel">Simulation model
              <select className="mt-2 block w-full min-w-[220px] border border-line bg-graphite p-3 text-white" value={model} onChange={e=>{setModel(e.target.value);setGlobalModel(e.target.value as typeof globalModel);}}>{models.map(m=><option key={m} value={m}>{m}</option>)}</select>
            </label>
            <label className="text-xs font-mono uppercase tracking-widest text-steel">Race round
              <select disabled={tab !== 'race'} className="mt-2 block w-full min-w-[160px] border border-line bg-graphite p-3 text-white disabled:opacity-40" value={round} onChange={e=>setRound(Number(e.target.value))}>{rounds.map(r=><option key={r} value={r}>Round {r}</option>)}</select>
            </label>
          </div>
          <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Scenario view">{(['race','drivers','teams'] as const).map(t=><button role="tab" aria-selected={tab===t} key={t} onClick={()=>setTab(t)} className={`border px-5 py-3 text-xs font-mono uppercase tracking-widest ${tab===t?'bg-red border-red text-white':'border-line text-steel hover:text-white'}`}>{t==='race'?'Race winners':t==='drivers'?'Driver championship':'Constructors'}</button>)}</div>
          <div className="mt-5 border border-line bg-panel p-5 md:p-8">
            <div className="mb-5 flex justify-between gap-4"><h3 className="text-xl font-semibold">{tab==='race' ? `Round ${round} · ${String(raceRows[0]?.circuit ?? 'Race')}` : tab==='drivers' ? 'Driver championship frequencies' : 'Constructor championship frequencies'}</h3><span className="label">{Number(data.simulation_count_per_model).toLocaleString()} runs / model</span></div>
            {chartRows.length===0 ? <p className="text-steel">No simulation data available for this selection.</p> : <div className="space-y-5">{chartRows.slice(0,12).map((r,i)=><div key={String(r.driver_id ?? r.constructor_id ?? i)}><div className="mb-2 flex justify-between gap-4 text-sm"><span>{clean(r[names])}</span><span className="font-mono tabular-nums">{pct(r[probKey])}</span></div><ProbabilityBar value={Number(r[probKey])} color={i===0?'#e10600':'#7b8391'}/>{tab==='race' ? <p className="mt-1 text-xs text-steel">Expected finish {num(r.expected_finish,2)} · Podium frequency {pct(r.podium_frequency)}</p> : tab==='drivers' ? <p className="mt-1 text-xs text-steel">Mean points {num(r.mean_points,1)} · 10–90% points range {num(r.points_p10,0)}–{num(r.points_p90,0)}</p> : <p className="mt-1 text-xs text-steel">Mean constructor points {num(r.mean_points,1)}</p>}</div>)}</div>}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-steel">Scenario frequency is the share of experimental simulations in which an event occurred, not a validated probability. The original Race Control and Championship pages still show Notebook 11 predictions.</p>
        </section>
        {!embedded && (
<section className="mt-16 border-t border-line pt-8"><p className="label">03 / KNOWN LIMITATIONS</p><div className="mt-5 grid gap-3 md:grid-cols-2">{data.limitations.map((s:string)=><div key={s} className="border border-line bg-graphite p-4 text-sm text-steel">{s}</div>)}</div></section>
        )}
      </div>
    </main>
  );
}
