'use client';
import { useData, useModel, MODEL_OPTIONS } from '@/data/ModelProvider';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { LineChart } from '@/components/charts/LineChart';
import { Eyebrow, PageHeader, Tag } from '@/components/ui/primitives';

import type { Driver } from '@/data';
import { DriverPortrait } from './DriverPortrait';

function Side({ d, align, onChange, other }: { d: Driver; align: 'left' | 'right'; onChange: (id: string) => void; other: string }) {
  const { data, driverStandings, getDriver, getHistory, IS_DEMO, standingOf, teamOf } = useData();
  const t = teamOf(d);
  const s = standingOf(d.id);
  const reduce = useReducedMotion();
  return (
    <div className="relative h-[46vh] min-h-[340px] overflow-hidden" style={{ background: `linear-gradient(${align === 'left' ? 150 : 210}deg, ${t.color}, ${t.accent} 85%)` }}>
      <AnimatePresence mode="wait">
        <motion.div key={d.id} className="absolute inset-0" initial={reduce ? false : { opacity: 0, x: align === 'left' ? -30 : 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
          <span className={`display absolute top-0 text-[14rem] leading-none ${align === 'left' ? '-left-3' : '-right-3'}`} style={{ color: t.ink === '#050505' ? 'rgb(0 0 0 / .16)' : 'rgb(255 255 255 / .16)' }}>
            {d.number || "—"}
          </span>
          <DriverPortrait driver={d} team={t} className={`absolute bottom-0 h-[88%] ${align === 'left' ? 'right-0' : 'left-0'}`} />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 to-transparent" />
          <div className={`absolute bottom-5 ${align === 'left' ? 'left-5' : 'right-5 text-right'}`}>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-white/70">{t.shortName} · P{s.rank}</p>
            <p className="display text-5xl text-white md:text-7xl">{d.lastName}</p>
          </div>
        </motion.div>
      </AnimatePresence>
      <select
        aria-label={`${align === 'left' ? 'First' : 'Second'} driver`}
        value={d.id}
        onChange={(e) => onChange(e.target.value)}
        className={`absolute top-4 z-10 border border-white/30 bg-black/60 px-2 py-1.5 font-mono text-xs text-white backdrop-blur ${align === 'left' ? 'left-4' : 'right-4'}`}
      >
        {driverStandings.map((x) => (
          <option key={x.driver.id} value={x.driver.id} disabled={x.driver.id === other}>
            {x.driver.code} · {x.driver.firstName} {x.driver.lastName}
          </option>
        ))}
      </select>
    </div>
  );
}

function Duel({ k, a, b, ca, cb, lowerBetter = false, tag }: { k: string; a: number; b: number; ca: string; cb: string; lowerBetter?: boolean; tag?: 'historical' }) {
  const reduce = useReducedMotion();
  const tot = Math.abs(a) + Math.abs(b) || 1;
  const fa = lowerBetter ? b / tot : a / tot;
  const aWins = lowerBetter ? a < b : a > b;
  const bWins = lowerBetter ? b < a : b > a;
  return (
    <div className="grid grid-cols-[4rem_1fr_4rem] items-center gap-3 border-b border-line/60 py-4 md:grid-cols-[6rem_1fr_6rem]">
      <span className={`num text-xl md:text-2xl ${aWins ? 'text-white' : 'text-steel'}`}>{a}</span>
      <div>
        <p className="label mb-2 flex items-center justify-center gap-2 text-center">
          {k} {tag && <span className="text-[0.55rem] text-steel/70">· hist.</span>}
        </p>
        <div className="flex h-2 bg-white/5">
          <motion.span initial={reduce ? false : { width: '50%' }} animate={{ width: `${fa * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} style={{ background: ca }} />
          <span className="w-[2px] bg-carbon" />
          <span className="flex-1" style={{ background: cb }} />
        </div>
      </div>
      <span className={`num text-right text-xl md:text-2xl ${bWins ? 'text-white' : 'text-steel'}`}>{b}</span>
    </div>
  );
}

export function DriverCompare({ initialA, initialB }: { initialA?: string; initialB?: string }) {
  const { data, driverStandings, getDriver, getHistory, IS_DEMO, standingOf, teamOf } = useData();
  const [a, setA] = useState(initialA && getDriver(initialA) ? initialA : driverStandings[0].driver.id);
  const [b, setB] = useState(initialB && getDriver(initialB) && initialB !== a ? initialB : driverStandings[1].driver.id);
  useEffect(() => {
    const u = new URL(window.location.href);
    u.searchParams.set('a', a);
    u.searchParams.set('b', b);
    window.history.replaceState(null, '', u);
  }, [a, b]);

  const A = getDriver(a)!, B = getDriver(b)!;
  const ta = teamOf(A), tb = teamOf(B);
  const sa = standingOf(a), sb = standingOf(b);
  const ha = getHistory(a), hb = getHistory(b);
  // if teammates share a colour, fall back to ivory for B
  const ca = ta.color, cb = ta.id === tb.id ? '#F2EFE8' : tb.color;
  const pa = data.forecasts.map((f) => f.predictions.find((p) => p.driverId === a)!.predictedPosition);
  const pb = data.forecasts.map((f) => f.predictions.find((p) => p.driverId === b)!.predictedPosition);
  const h2h = useMemo(() => pa.reduce((n, p, i) => n + (p < pb[i] ? 1 : 0), 0), [pa, pb]);

  return (
    <>
      <PageHeader eyebrow="Drivers / Head to head" title="Compare.">
        {IS_DEMO && <Tag kind="demo" />}
      </PageHeader>

      <section className="relative grid grid-cols-2 border-b border-line">
        <Side d={A} align="left" onChange={setA} other={b} />
        <Side d={B} align="right" onChange={setB} other={a} />
        <div className="pointer-events-none absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center bg-carbon ring-1 ring-line">
          <span className="display -rotate-45 text-2xl text-red">VS</span>
        </div>
      </section>

      <section className="mx-auto max-w-[1000px] px-5 py-16 md:px-10">
        <div className="flex items-center justify-between">
          <Eyebrow index="01">Projected season</Eyebrow>
          <Tag kind="forecast" />
        </div>
        <div className="mt-6">
          <Duel k="Projected points" a={sa.points} b={sb.points} ca={ca} cb={cb} />
          <Duel k="Projected wins" a={sa.wins} b={sb.wins} ca={ca} cb={cb} />
          <Duel k="Projected podiums" a={sa.podiums} b={sb.podiums} ca={ca} cb={cb} />
          <Duel k="Avg. predicted position" a={sa.avgPosition} b={sb.avgPosition} ca={ca} cb={cb} lowerBetter />
          <Duel k="Predicted ahead (races)" a={h2h} b={data.forecasts.length - h2h} ca={ca} cb={cb} />
        </div>
        {ha && hb && (
          <>
            <div className="mt-14 flex items-center justify-between">
              <Eyebrow index="02">{ha.season} season</Eyebrow>
              <Tag kind="historical" />
            </div>
            <div className="mt-6">
              <Duel k="Points" a={ha.points} b={hb.points} ca={ca} cb={cb} tag="historical" />
              <Duel k="Wins" a={ha.wins} b={hb.wins} ca={ca} cb={cb} tag="historical" />
              <Duel k="Podiums" a={ha.podiums} b={hb.podiums} ca={ca} cb={cb} tag="historical" />
              <Duel k="Avg. finish" a={ha.avgFinish} b={hb.avgFinish} ca={ca} cb={cb} lowerBetter tag="historical" />
            </div>
          </>
        )}
      </section>

      <section className="border-t border-line bg-panel">
        <div className="mx-auto max-w-[1440px] px-5 py-16 md:px-10">
          <Eyebrow index="03">Race by race</Eyebrow>
          <h2 className="display mt-4 text-5xl text-white md:text-6xl">Predicted position</h2>
          <div className="panel mt-8 p-4 md:p-6">
            <LineChart
              title={`Predicted finishing position by round: ${A.lastName} versus ${B.lastName}`}
              series={[
                { id: a, label: A.code, color: ca, values: pa },
                { id: b, label: B.code, color: cb, values: pb },
              ]}
              xLabels={data.circuits.map((c) => `R${c.round}`)}
              invert
              domain={[1, data.drivers.length]}
              height={340}
            />
          </div>
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            <div className="hatch border border-dashed border-line p-4">
              <Tag kind="missing" />
              <p className="mt-2 text-sm text-ivory">Lap-time comparison</p>
              <p className="mt-1 text-xs text-steel">Not produced by the current model; requires a lap-time prediction target.</p>
            </div>
            <div className="hatch border border-dashed border-line p-4">
              <Tag kind="missing" />
              <p className="mt-2 text-sm text-ivory">Qualifying head-to-head</p>
              <p className="mt-1 text-xs text-steel">Shown once qualifying predictions or historical grid data are exported.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
