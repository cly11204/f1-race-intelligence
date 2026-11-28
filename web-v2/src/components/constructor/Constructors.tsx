'use client';
import { useData, useModel, MODEL_OPTIONS } from '@/data/ModelProvider';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { LineChart } from '@/components/charts/LineChart';
import { Counter, Eyebrow, InView, PageHeader, Tag } from '@/components/ui/primitives';

import type { ConstructorStanding } from '@/data';
import { LiverySilhouette } from './LiverySilhouette';

function racePoints(teamId: string, data: ReturnType<typeof useData>["data"]) {
  return data.forecasts.map((f) =>
    f.predictions.filter((p) => data.drivers.find((d) => d.id === p.driverId)!.constructorId === teamId).reduce((s, p) => s + p.predictedPoints, 0),
  );
}

function TeamFeature({ s, flip }: { s: ConstructorStanding; flip: boolean }) {
  const { constructorStandings, cumulativeByTeam, data, IS_DEMO, standingOf } = useData();
  const reduce = useReducedMotion();
  const t = s.team;
  const pts = racePoints(t.id, data);
  const max = 43; // 25 + 18: the most a team can score in one race
  return (
    <article id={t.id} className="relative scroll-mt-20 overflow-hidden border-b border-line">
      <div className="absolute inset-y-0 left-0 w-1.5" style={{ background: t.color }} />
      <div className="pointer-events-none absolute inset-0 opacity-50" style={{ background: `radial-gradient(60% 80% at ${flip ? '20%' : '80%'} 50%, ${t.color}22, transparent 70%)` }} />
      <div className={`relative mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-16 md:px-10 md:py-24 lg:grid-cols-12 ${flip ? '' : ''}`}>
        <InView className={`lg:col-span-5 ${flip ? 'lg:order-2' : ''}`}>
          <div className="flex items-center gap-3">
            <span className="display text-6xl text-white/20">P{s.rank}</span>
            <span className="label">{t.base}</span>
          </div>
          <h2 className="display mt-2 text-[clamp(3rem,6vw,6rem)] text-white">{t.name}</h2>
          <dl className="mt-8 grid grid-cols-3 border-l border-t border-line">
            {[['Proj. points', s.points], ['Proj. wins', s.wins], ['Proj. podiums', s.podiums]].map(([k, v]) => (
              <div key={k as string} className="border-b border-r border-line p-4">
                <dt className="label">{k}</dt>
                <dd className="display mt-2 text-4xl text-white"><Counter value={v as number} /></dd>
              </div>
            ))}
          </dl>
          <div className="mt-6">
            <p className="label mb-3">Line-up · season data</p>
            <ul className="grid grid-cols-2 gap-2">
              {s.drivers.map((d) => {
                const ds = standingOf(d.id);
                return (
                  <li key={d.id}>
                    <Link href={`/drivers/${d.id}`} className="group flex items-center justify-between border border-line px-3 py-3 transition-colors hover:border-white/40">
                      <span>
                        <span className="num mr-2 text-xs" style={{ color: t.color }}>#{d.number || "—"}</span>
                        <span className="display text-2xl text-white group-hover:text-red">{d.lastName}</span>
                      </span>
                      <span className="num text-xs text-steel">P{ds.rank}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </InView>

        <div className={`lg:col-span-7 ${flip ? 'lg:order-1' : ''}`}>
          <motion.div
            initial={reduce ? false : { opacity: 0, x: flip ? -80 : 80 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-15%' }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <LiverySilhouette team={t} className={`w-full ${flip ? '-scale-x-100' : ''}`} />
          </motion.div>
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="label">Race-by-race projected points</p>
              <Tag kind="forecast" />
            </div>
            <div className="mt-3 flex h-20 items-end gap-[3px]" role="img" aria-label={`${t.name} projected points per race: ${pts.join(', ')}`}>
              {pts.map((p, i) => (
                <motion.span
                  key={i}
                  title={`R${i + 1} ${data.circuits[i].locality}: ${p} pts`}
                  className="flex-1"
                  style={{ background: p ? t.color : '#292D33', minHeight: 2 }}
                  initial={reduce ? false : { height: 0 }}
                  whileInView={{ height: `${Math.max(3, (p / max) * 100)}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.02 }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between font-mono text-[0.6rem] text-steel">
              <span>R1</span>
              <span>R{pts.length}</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export function Constructors() {
  const { constructorStandings, cumulativeByTeam, data, IS_DEMO, standingOf } = useData();
  const [sel, setSel] = useState<string[]>(constructorStandings.slice(0, 3).map((s) => s.team.id));
  const toggle = (id: string) => setSel((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id].slice(-5)));
  return (
    <>
      <PageHeader eyebrow={`Season ${data.season} / Constructors`} title={<>Engineering<br />meets competition.</>}>
        {IS_DEMO && <Tag kind="demo">Fictional teams</Tag>}
      </PageHeader>

      {/* index strip */}
      <nav aria-label="Teams" className="no-scrollbar sticky top-14 z-30 flex overflow-x-auto border-b border-line bg-carbon/90 backdrop-blur">
        {constructorStandings.map((s) => (
          <a key={s.team.id} href={`#${s.team.id}`} className="flex shrink-0 items-center gap-2 border-r border-line px-4 py-3 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-steel hover:bg-graphite hover:text-white">
            <span className="num text-[0.6rem]">P{s.rank}</span>
            <span className="h-3 w-1" style={{ background: s.team.color }} />
            {s.team.shortName}
          </a>
        ))}
      </nav>

      {/* compare */}
      <section className="border-b border-line bg-panel">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-14 md:px-10 lg:grid-cols-[18rem_1fr]">
          <div>
            <Eyebrow index="00">Compare constructors</Eyebrow>
            <p className="mt-4 text-sm text-steel">Cumulative projected points. Select up to five teams.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {constructorStandings.map((s) => {
                const on = sel.includes(s.team.id);
                return (
                  <button key={s.team.id} aria-pressed={on} onClick={() => toggle(s.team.id)} className={`flex items-center gap-2 border px-2.5 py-1.5 font-mono text-[0.68rem] ${on ? 'border-white/40 text-white' : 'border-line text-steel hover:text-ivory'}`}>
                    <span className="h-2.5 w-2.5" style={{ background: on ? s.team.color : 'transparent', boxShadow: `inset 0 0 0 1.5px ${s.team.color}` }} />
                    {s.team.shortName}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="panel p-4">
            <LineChart
              title="Cumulative projected constructors' points by round"
              xLabels={data.circuits.map((c) => `R${c.round}`)}
              series={sel.map((id) => {
                const s = constructorStandings.find((x) => x.team.id === id)!;
                return { id, label: s.team.shortName, color: s.team.color, values: cumulativeByTeam[id] };
              })}
              height={300}
              valueSuffix=" pts"
            />
          </div>
        </div>
      </section>

      {constructorStandings.map((s, i) => (
        <TeamFeature key={s.team.id} s={s} flip={i % 2 === 1} />
      ))}
      <p className="mx-auto max-w-[1440px] px-5 py-8 text-xs text-steel md:px-10">
        Car illustrations are livery placeholders. Real constructor imagery must be licensed (see docs/ASSETS.md). Historical
        constructor results are not in the connected exports and are therefore not shown.
      </p>
    </>
  );
}
