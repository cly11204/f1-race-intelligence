'use client';
import { useData, useModel, MODEL_OPTIONS } from '@/data/ModelProvider';
import Link from 'next/link';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { LineChart } from '@/components/charts/LineChart';
import { DriverCard } from '@/components/driver/DriverCard';
import { Eyebrow, InView, PageHeader, Tag } from '@/components/ui/primitives';


type Mode = 'drivers' | 'constructors';

export function Championship() {
  const { constructorStandings, cumulativeByDriver, cumulativeByTeam, data, driverStandings, IS_DEMO } = useData();
  const { isScenario, driverScenarios, constructorScenarios } = useModel();
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>('drivers');
  const [selD, setSelD] = useState<string[]>(driverStandings.slice(0, 4).map((s) => s.driver.id));
  const [selT, setSelT] = useState<string[]>(constructorStandings.slice(0, 4).map((s) => s.team.id));
  const [hoverRound, setHoverRound] = useState<number | null>(null);
  const xLabels = data.circuits.map((c) => `R${c.round}`);
  const leader = driverStandings[0];

  const toggle = (id: string) => {
    const [sel, set] = mode === 'drivers' ? [selD, setSelD] : [selT, setSelT];
    set(sel.includes(id) ? sel.filter((x) => x !== id) : sel.length >= 6 ? [...sel.slice(1), id] : [...sel, id]);
  };

  const series = useMemo(
    () =>
      mode === 'drivers'
        ? selD.map((id) => {
            const s = driverStandings.find((x) => x.driver.id === id)!;
            return { id, label: s.driver.code, color: s.team.color, values: cumulativeByDriver[id] };
          })
        : selT.map((id) => {
            const s = constructorStandings.find((x) => x.team.id === id)!;
            return { id, label: s.team.shortName, color: s.team.color, values: cumulativeByTeam[id] };
          }),
    [mode, selD, selT, driverStandings, constructorStandings, cumulativeByDriver, cumulativeByTeam],
  );

  // standings snapshot after the hovered round (or final)
  const snapIdx = hoverRound ?? data.forecasts.length - 1;
  const snapshot = useMemo(() => {
    const src = mode === 'drivers' ? cumulativeByDriver : cumulativeByTeam;
    const ranked = Object.entries(src).map(([id, v]) => ({ id, pts: v[snapIdx] })).sort((a, b) => b.pts - a.pts);
    return series.map((s) => ({ ...s, rank: ranked.findIndex((r) => r.id === s.id) + 1, pts: s.values[snapIdx] })).sort((a, b) => a.rank - b.rank);
  }, [mode, series, snapIdx]);

  const podium = [driverStandings[1], driverStandings[0], driverStandings[2]];

  return (
    <>
      <PageHeader eyebrow="Season / Championship forecast" title="The title fight.">
        <Tag kind="forecast">{isScenario ? "Experimental · expected points · uncalibrated" : "Deterministic"} · {data.forecasts.length} races</Tag>
        {IS_DEMO && <Tag kind="demo" />}
      </PageHeader>

      {/* ===== PODIUM ===== */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(50% 60% at 50% 30%, ${leader.team.color}33, transparent 70%)` }} />
        <div className="relative mx-auto grid max-w-[1200px] items-end gap-5 px-5 py-16 sm:grid-cols-3 md:px-10 md:py-24">
          {podium.map((s, i) => (
            <InView key={s.driver.id} delay={[0.15, 0, 0.3][i]} className={`${i === 1 ? 'sm:-mt-10 order-first sm:order-none' : 'sm:mb-0'} ${i === 1 ? 'sm:scale-[1.06]' : 'sm:opacity-95'}`}>
              <div className="mb-3 flex items-baseline justify-between">
                <span className={`display ${i === 1 ? 'text-7xl text-red' : 'text-6xl text-white/30'}`}>P{s.rank}</span>
                <span className="label">{s.gap ? `−${s.gap} pts` : isScenario ? 'Expected-points leader' : 'Projected champion'}</span>
              </div>
              <DriverCard s={s} size="hero" highlight={i === 1} href={`/drivers/${s.driver.id}`} />
            </InView>
          ))}
        </div>
      </section>

      {/* ===== LEADERBOARD ===== */}
      <section className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Eyebrow index="01">Projected standings</Eyebrow>
            <h2 className="display mt-4 text-6xl text-white md:text-7xl">Full classification</h2>
          </div>
          <div role="tablist" aria-label="Standings type" className="flex border border-line">
            {(['drivers', 'constructors'] as Mode[]).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => { setMode(m); setHoverRound(null); }}
                className={`relative px-5 py-2.5 font-mono text-[0.7rem] uppercase tracking-[0.16em] transition-colors ${mode === m ? 'text-white' : 'text-steel hover:text-ivory'}`}
              >
                {mode === m && <motion.span layoutId="tab-bg" className="absolute inset-0 bg-graphite" />}
                <span className="relative">{m}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                {(mode === 'drivers'
                  ? ['Pos', 'Driver', 'Constructor', 'Proj. pts', 'Gap', 'Wins', 'Podiums', 'Avg. pos', 'Chart']
                  : ['Pos', 'Constructor', 'Drivers', 'Proj. pts', 'Gap', 'Wins', 'Podiums', '', 'Chart']
                ).map((h, i) => (
                  <th key={i} scope="col" className={`label py-3 pr-4 font-normal ${i >= 3 && i <= 7 ? 'text-right' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <LayoutGroup>
              <tbody>
                {mode === 'drivers'
                  ? driverStandings.map((s) => (
                      <motion.tr layout={!reduce} key={s.driver.id} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="group border-b border-line/60 hover:bg-white/[0.03]">
                        <td className="num py-3 pr-4 text-lg text-white">{String(s.rank).padStart(2, '0')}</td>
                        <td className="py-3 pr-4">
                          <Link href={`/drivers/${s.driver.id}`} className="flex items-center gap-3">
                            <span className="h-7 w-1" style={{ background: s.team.color }} />
                            <span className="text-steel">{s.driver.firstName}</span>
                            <span className="display text-2xl text-white group-hover:text-red">{s.driver.lastName}</span>
                          </Link>
                        </td>
                        <td className="py-3 pr-4 text-sm text-steel">{s.team.shortName}</td>
                        <td className="num py-3 pr-4 text-right text-white">{s.points}</td>
                        <td className="num py-3 pr-4 text-right text-steel">{s.gap ? `−${s.gap}` : '—'}</td>
                        <td className="num py-3 pr-4 text-right text-ivory">{s.wins}</td>
                        <td className="num py-3 pr-4 text-right text-ivory">{s.podiums}</td>
                        <td className="num py-3 pr-4 text-right text-ivory">{s.avgPosition}</td>
                        <td className="py-3">
                          <input type="checkbox" aria-label={`Plot ${s.driver.lastName}`} checked={selD.includes(s.driver.id)} onChange={() => toggle(s.driver.id)} className="h-4 w-4 cursor-pointer accent-[#E10600]" />
                        </td>
                      </motion.tr>
                    ))
                  : constructorStandings.map((s) => (
                      <motion.tr layout={!reduce} key={s.team.id} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="group border-b border-line/60 hover:bg-white/[0.03]">
                        <td className="num py-3 pr-4 text-lg text-white">{String(s.rank).padStart(2, '0')}</td>
                        <td className="py-3 pr-4">
                          <Link href={`/constructors#${s.team.id}`} className="flex items-center gap-3">
                            <span className="h-7 w-1" style={{ background: s.team.color }} />
                            <span className="display text-2xl text-white group-hover:text-red">{s.team.name}</span>
                          </Link>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-steel">{s.drivers.map((d) => d.code).join(' · ')}</td>
                        <td className="num py-3 pr-4 text-right text-white">{s.points}</td>
                        <td className="num py-3 pr-4 text-right text-steel">{s.gap ? `−${s.gap}` : '—'}</td>
                        <td className="num py-3 pr-4 text-right text-ivory">{s.wins}</td>
                        <td className="num py-3 pr-4 text-right text-ivory">{s.podiums}</td>
                        <td />
                        <td className="py-3">
                          <input type="checkbox" aria-label={`Plot ${s.team.name}`} checked={selT.includes(s.team.id)} onChange={() => toggle(s.team.id)} className="h-4 w-4 cursor-pointer accent-[#E10600]" />
                        </td>
                      </motion.tr>
                    ))}
              </tbody>
            </LayoutGroup>
          </table>
        </div>
      </section>

      {/* ===== PROGRESSION ===== */}
      <section className="border-t border-line bg-panel">
        <div className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24">
          <Eyebrow index="02">Championship progression</Eyebrow>
          <h2 className="display mt-4 text-6xl text-white md:text-7xl">Round by round.</h2>
          <p className="mt-4 max-w-xl text-sm text-steel">
            Cumulative projected points, summed directly from each race forecast. Hover to inspect any round; tick rows above or
            the chips below to compare (max 6).
          </p>

          <div className="mt-8 flex flex-wrap gap-2">
            {(mode === 'drivers' ? driverStandings.map((s) => ({ id: s.driver.id, label: s.driver.code, color: s.team.color })) : constructorStandings.map((s) => ({ id: s.team.id, label: s.team.shortName, color: s.team.color }))).map((c) => {
              const on = (mode === 'drivers' ? selD : selT).includes(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => toggle(c.id)}
                  aria-pressed={on}
                  className={`flex items-center gap-2 border px-2.5 py-1.5 font-mono text-[0.7rem] transition-colors ${on ? 'border-white/40 bg-white/5 text-white' : 'border-line text-steel hover:text-ivory'}`}
                >
                  <span className="h-2.5 w-2.5" style={{ background: on ? c.color : 'transparent', boxShadow: `inset 0 0 0 1.5px ${c.color}` }} />
                  {c.label}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid gap-2 lg:grid-cols-[1fr_18rem]">
            <div className="panel p-4 md:p-6">
              <LineChart
                title={`Cumulative projected ${mode === 'drivers' ? 'drivers' : 'constructors'} championship points by round`}
                series={series}
                xLabels={xLabels}
                height={380}
                valueSuffix=" pts"
                onHoverIndex={setHoverRound}
              />
            </div>
            <aside className="panel p-5" aria-live="polite">
              <p className="label">Standings after</p>
              <p className="display mt-2 text-5xl text-white">
                {hoverRound == null ? 'Final' : `R${hoverRound + 1}`}
              </p>
              <p className="mt-1 font-mono text-xs text-steel">{data.circuits[snapIdx].grandPrix}</p>
              <ol className="mt-6 space-y-2">
                {snapshot.map((s) => (
                  <motion.li layout={!reduce} key={s.id} className="flex items-center justify-between border-b border-line/60 pb-2">
                    <span className="flex items-center gap-3">
                      <span className="num w-6 text-steel">P{s.rank}</span>
                      <span className="h-4 w-1" style={{ background: s.color }} />
                      <span className="font-mono text-sm text-white">{s.label}</span>
                    </span>
                    <span className="num text-sm text-ivory">{s.pts}</span>
                  </motion.li>
                ))}
              </ol>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
