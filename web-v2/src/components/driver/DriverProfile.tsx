'use client';
import { useData, useModel, MODEL_OPTIONS } from '@/data/ModelProvider';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { BarList } from '@/components/charts/BarList';
import { LineChart } from '@/components/charts/LineChart';
import { ApexButton, Counter, Eyebrow, InView, Tag } from '@/components/ui/primitives';

import { DriverPortrait } from './DriverPortrait';

const posColor = (p: number) => (p === 1 ? '#E10600' : p <= 3 ? '#F2EFE8' : p <= 10 ? '#8A9099' : '#292D33');

export function DriverProfile({ id }: { id: string }) {
  const { cumulativeByDriver, data, driversOf, driverStandings, getDriver, getHistory, IS_DEMO, standingOf, teamOf } = useData();
  const reduce = useReducedMotion();
  const d = getDriver(id)!;
  const team = teamOf(d);
  const s = standingOf(id);
  const h = getHistory(id);
  const mate = driversOf(team.id).find((x) => x.id !== id)!;
  const [hoverRace, setHoverRace] = useState<number | null>(null);
  const preds = data.forecasts.map((f) => f.predictions.find((p) => p.driverId === id)!);
  const idx = driverStandings.findIndex((x) => x.driver.id === id);
  const prev = driverStandings[(idx - 1 + driverStandings.length) % driverStandings.length].driver;
  const next = driverStandings[(idx + 1) % driverStandings.length].driver;
  const circuitEntries = h
    ? Object.entries(h.circuitAvgFinish)
        .map(([slug, v]) => ({ slug, v, c: data.circuits.find((c) => c.slug === slug)! }))
        .sort((a, b) => a.v - b.v)
    : [];
  const dark = team.ink === '#050505';
  const hr = hoverRace != null ? data.circuits[hoverRace] : null;

  return (
    <>
      {/* ===== HERO ===== */}
      <section className="relative overflow-hidden border-b border-line pt-14">
        <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="relative h-[60vh] min-h-[420px] overflow-hidden md:h-[78vh]" style={{ background: `linear-gradient(160deg, ${team.color}, ${team.accent} 85%)` }}>
            <motion.span
              aria-hidden
              initial={reduce ? false : { opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
              className="display absolute -left-4 top-6 select-none text-[clamp(14rem,30vw,26rem)] leading-none"
              style={{ color: dark ? 'rgb(0 0 0 / .16)' : 'rgb(255 255 255 / .16)' }}
            >
              {d.number || "—"}
            </motion.span>
            <div className="absolute inset-0" style={{ background: 'repeating-linear-gradient(115deg, rgb(255 255 255 / 0.06) 0 2px, transparent 2px 26px)' }} />
            <motion.div initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-x-0 bottom-0 h-[85%]">
              <DriverPortrait driver={d} team={team} className="h-full w-full" />
            </motion.div>
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-carbon to-transparent" />
          </div>
          <div className="relative flex flex-col justify-end px-5 pb-10 pt-10 md:px-12 md:pb-14">
            <div className="pointer-events-none absolute inset-0 tech-grid opacity-50" />
            <div className="relative">
              <div className="flex flex-wrap items-center gap-3">
                <Eyebrow>{team.name}</Eyebrow>
                {IS_DEMO && <Tag kind="demo">Fictional driver</Tag>}
              </div>
              <p className="mt-6 font-mono text-sm uppercase tracking-[0.2em] text-steel">{d.firstName}</p>
              <h1 className="display text-[clamp(4rem,10vw,9.5rem)] text-white">{d.lastName}</h1>
              <p className="mt-3 font-mono text-xs text-steel">
                #{d.number || "—"} · {d.code} · {d.nationality}
              </p>
              <dl className="mt-10 grid grid-cols-3 border-l border-t border-line md:grid-cols-5">
                {[
                  { k: 'Proj. rank', v: s.rank, pre: 'P' },
                  { k: 'Proj. points', v: s.points },
                  { k: 'Proj. wins', v: s.wins },
                  { k: 'Proj. podiums', v: s.podiums },
                  { k: 'Avg. position', v: s.avgPosition, dec: 1 },
                ].map((x) => (
                  <div key={x.k} className="border-b border-r border-line p-4">
                    <dt className="label">{x.k}</dt>
                    <dd className="display mt-2 text-4xl text-white md:text-5xl">
                      {x.pre}
                      <Counter value={x.v} decimals={x.dec ?? 0} />
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 flex flex-wrap gap-3">
                <ApexButton href={`/drivers/compare?a=${d.id}&b=${mate.id}`}>Compare with {mate.lastName}</ApexButton>
                <ApexButton href={`/race-control?driver=${d.id}`} variant="ghost">Open in Race Control</ApexButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== RACE BY RACE ===== */}
      <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow index="01">Race-by-race forecast</Eyebrow>
            <h2 className="display mt-4 text-6xl text-white">{data.forecasts.length} predictions.</h2>
          </div>
          <div className="min-h-12 text-right" aria-live="polite">
            {hr ? (
              <>
                <p className="label text-red">R{String(hr.round).padStart(2, '0')} · {hr.locality}</p>
                <p className="num mt-1 text-white">
                  P{preds[hoverRace!].predictedPosition} · +{preds[hoverRace!].predictedPoints} pts
                </p>
              </>
            ) : (
              <p className="label">Hover a round</p>
            )}
          </div>
        </div>
        <div role="list" className="mt-8 grid grid-cols-6 gap-1 sm:grid-cols-8 lg:grid-cols-12">
          {preds.map((p, i) => (
            <InView key={i} delay={i * 0.015}>
              <div
                role="listitem"
                tabIndex={0}
                onMouseEnter={() => setHoverRace(i)}
                onFocus={() => setHoverRace(i)}
                onMouseLeave={() => setHoverRace(null)}
                onBlur={() => setHoverRace(null)}
                aria-label={`Round ${i + 1} ${data.circuits[i].grandPrix}: predicted P${p.predictedPosition}`}
                className="group relative flex aspect-[3/4] cursor-default flex-col justify-between border border-line p-2 transition-colors hover:border-white/40"
                style={{ background: p.predictedPosition <= 3 ? `${team.color}26` : undefined }}
              >
                <span className="num text-[0.6rem] text-steel">R{i + 1}</span>
                <span className="display text-3xl md:text-4xl" style={{ color: posColor(p.predictedPosition) === '#292D33' ? '#5b616b' : posColor(p.predictedPosition) }}>
                  {p.predictedPosition}
                </span>
                <span className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: posColor(p.predictedPosition) }} />
              </div>
            </InView>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 font-mono text-[0.65rem] text-steel">
          {[['#E10600', 'Win'], ['#F2EFE8', 'Podium'], ['#8A9099', 'Points'], ['#292D33', 'Outside points']].map(([c, l]) => (
            <span key={l} className="flex items-center gap-2"><span className="h-[3px] w-4" style={{ background: c }} />{l}</span>
          ))}
        </div>
      </section>

      {/* ===== TRAJECTORY + HISTORY ===== */}
      <section className="border-t border-line bg-panel">
        <div className="mx-auto grid max-w-[1440px] gap-2 px-5 py-16 md:px-10 md:py-24 lg:grid-cols-12">
          <div className="panel p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <p className="label text-ivory">Projected points · vs teammate</p>
              <Tag kind="forecast" />
            </div>
            <div className="mt-4">
              <LineChart
                title={`Cumulative projected points for ${d.lastName} and ${mate.lastName}`}
                xLabels={data.circuits.map((c) => `R${c.round}`)}
                series={[
                  { id: d.id, label: d.code, color: team.color, values: cumulativeByDriver[d.id] },
                  { id: mate.id, label: mate.code, color: '#8A9099', dashed: true, values: cumulativeByDriver[mate.id] },
                ]}
                height={320}
                valueSuffix=" pts"
              />
            </div>
          </div>
          <div className="panel p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <p className="label text-ivory">{h?.season ?? 'Prior'} season</p>
              <Tag kind="historical" />
            </div>
            {h ? (
              <>
                <dl className="mt-4 grid grid-cols-5 gap-2 border-b border-line pb-5">
                  {[['Pts', h.points], ['Wins', h.wins], ['Pods', h.podiums], ['Avg', h.avgFinish], ['DNF', h.dnfs]].map(([k, v]) => (
                    <div key={k as string}>
                      <dt className="label text-[0.6rem]">{k}</dt>
                      <dd className="num mt-1 text-2xl text-white">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="label mt-5">Strongest circuits · avg. finish</p>
                <div className="mt-3">
                  <BarList title="Best circuits by historical average finish" invert max={data.drivers.length} items={circuitEntries.slice(0, 5).map((e) => ({ id: e.slug, label: e.c.locality.slice(0, 7), value: e.v, color: team.color }))} />
                </div>
                <p className="label mt-5">Weakest circuits</p>
                <div className="mt-3">
                  <BarList title="Weakest circuits by historical average finish" invert max={data.drivers.length} items={circuitEntries.slice(-3).reverse().map((e) => ({ id: e.slug, label: e.c.locality.slice(0, 7), value: e.v, color: '#5b616b' }))} />
                </div>
              </>
            ) : (
              <p className="mt-4 text-sm text-steel">No historical data for this driver.</p>
            )}
          </div>
        </div>
      </section>

      {/* ===== PREV / NEXT ===== */}
      <nav aria-label="More drivers" className="grid border-t border-line md:grid-cols-2">
        {[{ x: prev, l: '← Previous' }, { x: next, l: 'Next →' }].map(({ x, l }, i) => (
          <Link key={l} href={`/drivers/${x.id}`} className={`group flex items-center justify-between gap-4 px-5 py-10 transition-colors hover:bg-graphite md:px-10 ${i === 0 ? 'md:border-r md:border-line' : 'md:flex-row-reverse md:text-right'}`}>
            <span className="label">{l}</span>
            <span className="display text-5xl text-white group-hover:text-red">{x.lastName}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
