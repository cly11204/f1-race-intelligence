'use client';
import { useData, useModel, MODEL_OPTIONS } from '@/data/ModelProvider';
import Link from 'next/link';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BarList } from '@/components/charts/BarList';
import { LineChart } from '@/components/charts/LineChart';
import { DriverPortrait } from '@/components/driver/DriverPortrait';
import { Counter, Tag } from '@/components/ui/primitives';

import { CircuitMap } from './CircuitMap';

function Panel({ title, right, children, className = '' }: { title: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`panel flex min-w-0 flex-col ${className}`} aria-label={title}>
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="label flex items-center gap-2 text-ivory">
          <span className="h-1.5 w-1.5 bg-red" />
          {title}
        </h2>
        {right}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}

function Missing({ what, need }: { what: string; need: string }) {
  return (
    <div className="hatch flex h-full min-h-28 flex-col justify-center gap-2 border border-dashed border-line p-4">
      <Tag kind="missing" />
      <p className="text-sm text-ivory">{what}</p>
      <p className="text-xs leading-relaxed text-steel">{need}</p>
    </div>
  );
}

export function RaceControl({ initialRound = 1, initialDriver }: { initialRound?: number; initialDriver?: string }) {
  const { data, driversOf, getCircuit, getDriver, getForecast, getHistory, IS_DEMO, predictionFor, standingOf, teamOf } = useData();
  const { isScenario } = useModel();
  const reduce = useReducedMotion();
  const [round, setRound] = useState(Math.min(Math.max(1, initialRound), data.forecasts.length));
  const forecast = getForecast(round);
  const [driverId, setDriverId] = useState<string>(initialDriver && getDriver(initialDriver) ? initialDriver : forecast.predictions[0].driverId);
  const [fullGrid, setFullGrid] = useState(false);
  const circuit = getCircuit(round);
  const driver = getDriver(driverId)!;
  const team = teamOf(driver);
  const pred = predictionFor(round, driverId);
  const hist = getHistory(driverId);
  const standing = standingOf(driverId);
  const mate = driversOf(team.id).find((d) => d.id !== driverId)!;
  const rail = useRef<HTMLDivElement>(null);

  // keep URL shareable without re-rendering the route
  useEffect(() => {
    const u = new URL(window.location.href);
    u.searchParams.set('round', String(round));
    u.searchParams.set('driver', driverId);
    window.history.replaceState(null, '', u);
  }, [round, driverId]);

  useEffect(() => {
    rail.current?.querySelector<HTMLElement>(`[data-round="${round}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }, [round, reduce]);

  // keyboard: ←/→ change round
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea')) return;
      if (e.key === 'ArrowRight') setRound((r) => Math.min(data.forecasts.length, r + 1));
      if (e.key === 'ArrowLeft') setRound((r) => Math.max(1, r - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const rows = fullGrid ? forecast.predictions : forecast.predictions.slice(0, 10);
  const xLabels = data.circuits.map((c) => `R${c.round}`);
  const seasonSeries = [
      { id: driverId, label: driver.code, color: team.color, values: data.forecasts.map((f) => f.predictions.find((p) => p.driverId === driverId)!.predictedPosition) },
      { id: mate.id, label: mate.code, color: '#8A9099', dashed: true, values: data.forecasts.map((f) => f.predictions.find((p) => p.driverId === mate.id)!.predictedPosition) },
  ];
  const circuitHistory = useMemo(
    () =>
      data.history
        .map((h) => ({ h, d: getDriver(h.driverId)! }))
        .filter((x) => x.h.circuitAvgFinish[circuit.slug] != null)
        .sort((a, b) => a.h.circuitAvgFinish[circuit.slug] - b.h.circuitAvgFinish[circuit.slug])
        .slice(0, 8)
        .map(({ h, d }) => ({ id: d.id, label: d.code, value: h.circuitAvgFinish[circuit.slug], color: teamOf(d).color, active: d.id === driverId })),
    [circuit.slug, driverId],
  );

  return (
    <div className="mx-auto max-w-[1600px] px-3 pb-24 pt-[4.5rem] md:px-6">
      {/* ===== HEADER ===== */}
      <div className="panel mt-2 flex flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="label text-ivory">
            APEX <span className="text-red">/</span> Race control
          </p>
          <span className="hidden h-6 w-px bg-line md:block" />
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 bg-amber" />
            <span className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-amber">Preseason simulation · not live</span>
          </div>
          {IS_DEMO && <Tag kind="demo" />}
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="label shrink-0">Season {data.season}</span>
          <button aria-label="Previous round" onClick={() => setRound((r) => Math.max(1, r - 1))} disabled={round === 1} className="h-8 w-8 border border-line text-ivory hover:border-red disabled:opacity-30">‹</button>
          <select
            aria-label="Select race"
            value={round}
            onChange={(e) => setRound(+e.target.value)}
            className="h-8 min-w-0 max-w-[15rem] flex-1 cursor-pointer border border-line bg-graphite px-2 font-mono text-xs text-white"
          >
            {data.circuits.map((c) => (
              <option key={c.round} value={c.round}>
                R{String(c.round).padStart(2, '0')} · {c.grandPrix}
              </option>
            ))}
          </select>
          <button aria-label="Next round" onClick={() => setRound((r) => Math.min(data.forecasts.length, r + 1))} disabled={round === data.forecasts.length} className="h-8 w-8 border border-line text-ivory hover:border-red disabled:opacity-30">›</button>
        </div>
      </div>

      {/* ===== ROUND RAIL ===== */}
      <div ref={rail} className="no-scrollbar mt-2 flex gap-px overflow-x-auto border border-line bg-line" role="tablist" aria-label="Rounds">
        {data.circuits.map((c) => (
          <button
            key={c.round}
            data-round={c.round}
            role="tab"
            aria-selected={c.round === round}
            onClick={() => setRound(c.round)}
            className={`relative flex min-w-[5.5rem] flex-col items-start gap-1 px-3 py-2 text-left transition-colors ${c.round === round ? 'bg-graphite' : 'bg-panel hover:bg-graphite/70'}`}
          >
            <span className={`num text-[0.65rem] ${c.round === round ? 'text-red' : 'text-steel'}`}>R{String(c.round).padStart(2, '0')}</span>
            <span className={`truncate font-display text-base font-bold uppercase italic leading-none ${c.round === round ? 'text-white' : 'text-steel'}`}>{c.locality}</span>
            {c.round === round && <motion.span layoutId="round-ind" className="absolute inset-x-0 bottom-0 h-[2px] bg-red" />}
          </button>
        ))}
      </div>

      {/* ===== TITLE STRIP ===== */}
      <div className="flex flex-col gap-1 py-6 md:flex-row md:items-end md:justify-between">
        <AnimatePresence mode="wait">
          <motion.div key={round} initial={reduce ? false : { opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.35 }}>
            <p className="label text-red">Round {String(round).padStart(2, '0')} / {data.forecasts.length}</p>
            <h1 className="display mt-2 text-[clamp(2.6rem,6vw,5.5rem)] text-white">{circuit.grandPrix}</h1>
          </motion.div>
        </AnimatePresence>
        <p className="font-mono text-xs text-steel md:pb-3">
          {circuit.circuit} · {circuit.locality}, {circuit.country}
        </p>
      </div>

      {/* ===== MAIN WORKSPACE ===== */}
      <div className="grid gap-2 lg:grid-cols-12">
        {/* Left — forecast */}
        <Panel title="Race forecast" className="lg:col-span-3" right={<span className="label">Pos · Pts</span>}>
          <LayoutGroup>
            <ol>
              {rows.map((p) => {
                const d = getDriver(p.driverId)!;
                const t = teamOf(d);
                const active = d.id === driverId;
                return (
                  <motion.li key={d.id} layout={!reduce} transition={{ type: 'spring', stiffness: 420, damping: 38 }}>
                    <button
                      onClick={() => setDriverId(d.id)}
                      aria-pressed={active}
                      className={`grid w-full grid-cols-[2rem_3px_1fr_auto] items-center gap-3 border-b border-line/50 px-4 py-2 text-left transition-colors ${active ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'}`}
                    >
                      <span className={`num text-sm ${p.predictedPosition <= 3 ? 'text-white' : 'text-steel'}`}>{String(p.predictedPosition).padStart(2, '0')}</span>
                      <span className="h-5" style={{ background: t.color }} />
                      <span className="flex min-w-0 items-baseline gap-2">
                        <span className="font-mono text-sm font-semibold text-white">{d.code}</span>
                        <span className="truncate text-xs text-steel">{t.shortName}</span>
                      </span>
                      <span className={`num text-xs ${p.predictedPoints ? 'text-ivory' : 'text-line'}`}>{p.predictedPoints ? `+${p.predictedPoints}` : '—'}</span>
                    </button>
                  </motion.li>
                );
              })}
            </ol>
          </LayoutGroup>
          <button onClick={() => setFullGrid((f) => !f)} className="w-full px-4 py-3 text-left font-mono text-[0.65rem] uppercase tracking-[0.16em] text-steel hover:text-white" aria-expanded={fullGrid}>
            {fullGrid ? '− Top 10 only' : `+ Full grid (${forecast.predictions.length})`}
          </button>
        </Panel>

        {/* Center — circuit */}
        <Panel
          title="Circuit intelligence"
          className="lg:col-span-6"
          right={<span className="label">{!circuit.path ? 'Unknown layout' : circuit.type === 'street' ? 'Street circuit' : 'Permanent circuit'}</span>}
        >
          <div className="relative grid h-full md:grid-cols-[1fr_12rem]">
            <div className="relative aspect-square md:aspect-auto md:min-h-[30rem]">
              <div className="absolute inset-0 tech-grid" />
              <CircuitMap circuit={circuit} accent={team.color} className="absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)]" />
              <div className="absolute left-4 top-4">
                <p className="label">Selected</p>
                <p className="mt-1 flex items-center gap-2 font-mono text-sm text-white">
                  <span className="h-3 w-1" style={{ background: team.color }} />
                  {driver.code} · P{pred.predictedPosition} · +{pred.predictedPoints}
                </p>
              </div>
              <div className="absolute bottom-4 left-4 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: team.color }} />
                <span className="label">Start / finish</span>
              </div>
            </div>
            <dl className="grid grid-cols-2 border-t border-line md:grid-cols-1 md:border-l md:border-t-0">
              {[
                { k: 'Lap length', v: circuit.lengthM ? (circuit.lengthM / 1000).toFixed(3) : "—", u: 'km' },
                { k: 'First Grand Prix', v: String(circuit.firstGp || "—"), u: '' },
                { k: 'Layout', v: !circuit.path ? '—' : circuit.type === 'street' ? 'Street' : 'Permanent', u: '' },
                { k: `${driver.code} avg. finish here`, v: hist?.circuitAvgFinish[circuit.slug]?.toFixed(1) ?? '—', u: 'hist.' },
                { k: `${driver.code} forecast`, v: `P${pred.predictedPosition}`, u: 'model' },
              ].map((r) => (
                <div key={r.k} className="border-b border-r border-line/60 p-4 md:border-r-0">
                  <dt className="label">{r.k}</dt>
                  <dd className="mt-2 flex items-baseline gap-1.5">
                    <span className="num text-xl text-white">{r.v}</span>
                    {r.u && <span className="font-mono text-[0.65rem] text-steel">{r.u}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </Panel>

        {/* Right — driver */}
        <Panel title="Driver intelligence" className="lg:col-span-3" right={<Link href={`/drivers/${driver.id}`} className="label hover:text-white">Profile →</Link>}>
          <AnimatePresence mode="wait">
            <motion.div key={driverId} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <div className="relative h-52 overflow-hidden" style={{ background: `linear-gradient(150deg, ${team.color}, ${team.accent})` }}>
                <span className="display absolute -right-1 -top-2 text-[9rem] leading-none" style={{ color: team.ink === '#050505' ? 'rgb(0 0 0 / .18)' : 'rgb(255 255 255 / .18)' }}>
                  {driver.number || "—"}
                </span>
                <DriverPortrait driver={driver} team={team} className="absolute bottom-0 left-1/2 h-[95%] -translate-x-1/2" />
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 to-transparent" />
                <div className="absolute bottom-3 left-4">
                  <p className="font-mono text-[0.65rem] uppercase tracking-[0.14em] text-white/70">{driver.firstName} · {team.shortName}</p>
                  <p className="display text-4xl text-white">{driver.lastName}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 border-b border-line">
                <div className="border-r border-line p-4">
                  <p className="label">Predicted finish</p>
                  <p className="display mt-2 text-5xl text-white">P<Counter value={pred.predictedPosition} /></p>
                </div>
                <div className="p-4">
                  <p className="label">Race points</p>
                  <p className="display mt-2 text-5xl text-white">+<Counter value={pred.predictedPoints} /></p>
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <p className="label">{hist?.season ?? '—'} season</p>
                  <Tag kind="historical" />
                </div>
                <dl className="mt-3 grid grid-cols-4 gap-2">
                  {[
                    ['Pts', hist?.points],
                    ['Wins', hist?.wins],
                    ['Pods', hist?.podiums],
                    ['Avg', hist?.avgFinish],
                  ].map(([k, v]) => (
                    <div key={k as string}>
                      <dt className="label text-[0.6rem]">{k}</dt>
                      <dd className="num mt-1 text-lg text-white">{v ?? '—'}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                  <p className="label">Projected title rank</p>
                  <p className="num text-white">P{standing.rank} · {standing.points} pts</p>
                </div>
              </div>
              <div className="border-t border-line p-4">
                <p className="label mb-2">Historical model inputs</p>{Object.entries(pred.inputs ?? {}).map(([k,v]) => <div key={k} className="flex justify-between gap-2 text-xs py-1"><span>{k.replaceAll("_", " ")}</span><span>{v == null ? "—" : v.toFixed(3)}</span></div>)}<Missing what="Per-prediction explanations" need="Requires feature attributions (e.g. SHAP values) to be exported with each prediction." />
              </div>
            </motion.div>
          </AnimatePresence>
        </Panel>

        {/* ===== BOTTOM WORKSPACE ===== */}
        <Panel title="Predicted race points" className="lg:col-span-4" right={<span className="label">Top 10</span>}>
          <div className="p-4">
            <BarList
              title="Predicted race points, top ten"
              max={25}
              onSelect={setDriverId}
              items={forecast.predictions.slice(0, 10).map((p) => {
                const d = getDriver(p.driverId)!;
                return { id: d.id, label: d.code, value: p.predictedPoints, color: teamOf(d).color, active: d.id === driverId };
              })}
            />
          </div>
        </Panel>

        <Panel
          title={`Season trajectory · ${driver.code} vs ${mate.code}`}
          className="lg:col-span-5"
          right={<span className="label">Predicted position</span>}
        >
          <div className="p-4">
            <LineChart
              title={`Predicted finishing position by round for ${driver.code} and teammate ${mate.code}`}
              series={seasonSeries}
              xLabels={xLabels}
              invert
              domain={[1, data.drivers.length]}
              highlightIndex={round - 1}
              height={250}
              valueSuffix=""
            />
            <div className="mt-2 flex gap-4 font-mono text-[0.65rem] text-steel">
              <span className="flex items-center gap-2"><span className="h-0.5 w-4" style={{ background: team.color }} />{driver.code}</span>
              <span className="flex items-center gap-2"><span className="h-0.5 w-4 border-t border-dashed border-steel" />{mate.code} (teammate)</span>
              <span className="flex items-center gap-2"><span className="h-3 w-2 bg-red/30" />This round</span>
            </div>
          </div>
        </Panel>

        <Panel title="Circuit history" className="lg:col-span-3" right={<Tag kind="historical">Avg. finish</Tag>}>
          <div className="p-4">
            {circuitHistory.length ? <BarList title={`Best historical average finish at ${circuit.circuit}`} items={circuitHistory} max={data.drivers.length} invert onSelect={setDriverId} /> : <p className="text-steel text-xs">Season history not connected; see historical model inputs above.</p>}
            <p className="mt-3 text-[0.68rem] leading-relaxed text-steel">Lower is better. Average over available prior seasons.</p>
          </div>
        </Panel>

        <Panel title="Data dependencies" className="lg:col-span-12">
          <div className="grid gap-2 p-4 md:grid-cols-3">
            <Missing what="Lap-time predictions" need="The current model predicts finishing order only. Needs a lap-time regression target and timing data." />
            <Missing what="Strategy & tyre analysis" need="Needs stint / compound history and a strategy model. Not shown to avoid implying unsupported analysis." />
            <div className="border border-amber/30 bg-amber/5 p-4">
  <p className="font-mono text-xs uppercase tracking-widest text-amber">
    EXPERIMENTAL
  </p>
  <p className="mt-3 text-sm text-white">Forecast uncertainty</p>
  <p className="mt-2 text-xs leading-relaxed text-steel">
    Experimental simulations estimate race win and podium frequencies,
    expected finishing positions, and championship outcomes.
    Results are not independently calibrated.
  </p>
  <a href="/methodology#model-lab"
     className="mt-3 inline-block text-xs text-amber underline">
    Explore simulations
  </a>
</div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
