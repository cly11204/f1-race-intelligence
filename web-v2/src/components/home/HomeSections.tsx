'use client';
import { useData, useModel, MODEL_OPTIONS } from '@/data/ModelProvider';
import Link from 'next/link';
import { DriverCard } from '@/components/driver/DriverCard';
import { CircuitMap } from '@/components/race/CircuitMap';
import { ApexButton, Counter, Eyebrow, InView, Tag } from '@/components/ui/primitives';


export function HomeSections() {
  const { constructorStandings, data, driverStandings, getCircuit, getDriver, getForecast, teamOf } = useData();
  const { isScenario } = useModel();
  const leader = driverStandings[0];
  const second = driverStandings[1];
  const r1 = getCircuit(1);
  const f1 = getForecast(1);

  return (
    <div className="relative z-10 bg-carbon">
      {/* ===== 03 SEASON FORECAST ===== */}
      <section className="mx-auto max-w-[1440px] px-5 py-28 md:px-10 md:py-40">
        <InView>
          <div className="flex flex-wrap items-center gap-3">
            <Eyebrow index="01">Season forecast</Eyebrow>
            <Tag kind="forecast">{isScenario ? "Experimental expected outcomes" : "Original deterministic forecast"}</Tag>
            <Tag kind="forecast">Provisional calendar & lineup</Tag>
          </div>
          <h2 className="display mt-6 max-w-5xl text-[clamp(3rem,7.5vw,7rem)] text-white">
            {data.forecasts.length} rounds. {data.drivers.length} drivers. <span className="text-red">Your model.</span>
          </h2>
        </InView>
        <div className="mt-16 grid grid-cols-2 border-l border-t border-line md:grid-cols-4">
          {[
            { k: 'Rounds forecast', v: data.forecasts.length, sub: 'Provisional calendar' },
            { k: isScenario ? 'Expected-points leader' : 'Projected leader', v: leader.points, sub: `${leader.driver.lastName} · ${isScenario ? 'expected pts' : 'pts'}` },
            { k: isScenario ? 'Expected-points margin' : 'Title margin', v: leader.points - second.points, sub: `over ${second.driver.lastName}` },
            { k: isScenario ? 'Expected team leader' : 'Constructors’ leader', v: constructorStandings[0].points, sub: `${constructorStandings[0].team.shortName} · pts` },
          ].map((s, i) => (
            <InView key={s.k} delay={i * 0.06} className="border-b border-r border-line p-6 md:p-8">
              <p className="label">{s.k}</p>
              <p className="display mt-4 text-6xl text-white md:text-7xl"><Counter value={s.v} /></p>
              <p className="mt-2 font-mono text-xs text-steel">{s.sub}</p>
            </InView>
          ))}
        </div>
      </section>

      {/* ===== 04 CONTENDERS ===== */}
      <section className="relative overflow-hidden border-y border-line py-28 md:py-36">
        <div className="pointer-events-none absolute inset-0 red-glow opacity-60" />
        <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <InView>
              <Eyebrow index="02">The contenders</Eyebrow>
              <h2 className="display mt-6 text-[clamp(3rem,7vw,6.5rem)] text-white">The title fight.</h2>
            </InView>
            <ApexButton href="/championship" variant="ghost">Full championship</ApexButton>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-3">
            {driverStandings.slice(0, 3).map((s, i) => (
              <InView key={s.driver.id} delay={i * 0.1}>
                <DriverCard s={s} href={`/drivers/${s.driver.id}`} />
              </InView>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 05 RACE PREDICTION ===== */}
      <section className="mx-auto grid max-w-[1440px] gap-12 px-5 py-28 md:grid-cols-12 md:px-10 md:py-40">
        <InView className="md:col-span-5">
          <Eyebrow index="03">Opening round</Eyebrow>
          <p className="label mt-8 text-red">Round {String(r1.round).padStart(2, '0')}</p>
          <h2 className="display mt-2 text-[clamp(3rem,6vw,5.5rem)] text-white">{r1.grandPrix.replace(' Grand Prix', '')}</h2>
          <p className="mt-2 font-mono text-sm text-steel">{r1.circuit} · {r1.locality}</p>
          <div className="relative mt-8 aspect-square max-w-md">
            <div className="absolute inset-0 tech-grid" />
            <CircuitMap circuit={r1} className="relative h-full w-full" />
          </div>
        </InView>
        <InView className="md:col-span-7" delay={0.1}>
          <div className="panel">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <span className="label">Projected classification</span>
              <Tag kind="forecast">Preseason sim.</Tag>
            </div>
            <ol>
              {f1.predictions.slice(0, 10).map((p) => {
                const d = getDriver(p.driverId)!;
                const t = teamOf(d);
                return (
                  <li key={p.driverId} className="grid grid-cols-[3rem_4px_1fr_auto] items-center gap-4 border-b border-line/60 px-5 py-3 last:border-0">
                    <span className={`num text-lg ${p.predictedPosition <= 3 ? 'text-white' : 'text-steel'}`}>{String(p.predictedPosition).padStart(2, '0')}</span>
                    <span className="h-6 w-1" style={{ background: t.color }} />
                    <span className="flex items-baseline gap-3">
                      <span className="font-mono text-sm font-semibold text-white">{d.code}</span>
                      <span className="hidden text-sm text-steel sm:inline">{d.firstName} {d.lastName}</span>
                    </span>
                    <span className="num text-sm text-ivory">+{p.predictedPoints}</span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="mt-6">
            <ApexButton href="/race-control">Open in Race Control</ApexButton>
          </div>
        </InView>
      </section>

      {/* ===== 06 CAPABILITIES ===== */}
      <section className="border-t border-line carbon">
        <div className="mx-auto max-w-[1440px] px-5 py-28 md:px-10 md:py-36">
          <InView>
            <Eyebrow index="04">What the model does</Eyebrow>
            <h2 className="display mt-6 max-w-4xl text-[clamp(3rem,7vw,6.5rem)] text-white">From history to the grid.</h2>
          </InView>
          <div className="mt-16 grid gap-px bg-line md:grid-cols-3">
            {[
              { n: '01', h: 'Race forecasts', b: 'A predicted finishing order for every driver at every round, converted to projected points.', href: '/race-control' },
              { n: '02', h: 'Championship aggregation', b: 'Race-level predictions summed round by round into projected drivers’ and constructors’ standings.', href: '/championship' },
              { n: '03', h: 'Driver intelligence', b: 'Projected form set against historical results, circuit by circuit and teammate against teammate.', href: '/drivers' },
            ].map((c, i) => (
              <InView key={c.n} delay={i * 0.08} className="bg-carbon">
                <Link href={c.href} className="group block h-full p-8 transition-colors hover:bg-graphite md:p-10">
                  <span className="num text-sm text-red">{c.n}</span>
                  <h3 className="display mt-10 text-4xl text-white md:text-5xl">{c.h}</h3>
                  <p className="mt-4 max-w-sm text-sm leading-relaxed text-steel">{c.b}</p>
                  <span className="mt-10 inline-block font-mono text-[0.68rem] uppercase tracking-[0.18em] text-ivory transition-transform group-hover:translate-x-1">Explore →</span>
                </Link>
              </InView>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 07 CTA ===== */}
      <section className="relative overflow-hidden border-t border-line">
        <div className="pointer-events-none absolute inset-0 tech-grid opacity-50" />
        <div className="relative mx-auto flex max-w-[1440px] flex-col items-start gap-10 px-5 py-32 md:px-10 md:py-48">
          <Eyebrow>Lights out</Eyebrow>
          <Link href="/race-control" className="group display text-[clamp(4rem,14vw,14rem)] text-white transition-colors hover:text-red">
            Enter race
            <br />
            control <span className="inline-block transition-transform duration-500 group-hover:translate-x-6">→</span>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-5 py-10 pb-20 md:flex-row md:items-center md:justify-between md:px-10">
        <p className="label">APEX · Intelligence at the limit</p>
        <p className="max-w-xl text-xs leading-relaxed text-steel">
          Independent portfolio project. Not affiliated with Formula 1, the FIA or any team. Forecasts are model outputs, not live
          data. Circuit outlines © Tomislav Bacinger, MIT License.
        </p>
      </div>
    </footer>
  );
}
