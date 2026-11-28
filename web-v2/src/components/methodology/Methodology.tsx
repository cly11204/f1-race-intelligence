'use client';
import { data } from '@/data';
import { useData } from '@/data/ModelProvider';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { BarList } from '@/components/charts/BarList';
import { LineChart } from '@/components/charts/LineChart';
import { Eyebrow, RevealLines, Tag } from '@/components/ui/primitives';

const POINTS = [25,18,15,12,10,8,6,4,2,1];

const GROUP_COLOR = { driver: '#E10600', constructor: '#F2EFE8', circuit: '#FFB000', race: '#8A9099' } as const;

/* ---------- visuals for each stage ---------- */
function FlowDiagram() {
  const sources = ['Race results', 'Drivers', 'Constructors', 'Circuits'];
  return (
    <svg viewBox="0 0 560 300" className="w-full" role="img" aria-label="Historical sources flowing into a single training dataset">
      {sources.map((s, i) => {
        const y = 30 + i * 60;
        return (
          <g key={s}>
            <rect x="0" y={y - 18} width="150" height="36" fill="#14171C" stroke="#292D33" />
            <text x="14" y={y + 4} className="fill-ivory font-mono text-[12px]">{s}</text>
            <path d={`M150 ${y} C 260 ${y}, 280 150, 380 150`} fill="none" stroke="#292D33" strokeWidth="1.5" />
            <path d={`M150 ${y} C 260 ${y}, 280 150, 380 150`} fill="none" stroke="#E10600" strokeWidth="1.5" strokeDasharray="6 14" className="motion-safe:animate-[flow_1.4s_linear_infinite]" />
          </g>
        );
      })}
      <rect x="380" y="110" width="180" height="80" fill="#E10600" />
      <text x="396" y="142" className="fill-white font-mono text-[11px] tracking-widest">TRAINING SET</text>
      <text x="396" y="168" className="fill-white/80 font-mono text-[11px]">1 row = driver × race</text>
    </svg>
  );
}

function CleaningVisual() {
  const rows = [
    { t: 'Normalise driver / team identities across seasons', s: 'keep' },
    { t: 'Map circuits to a stable key', s: 'keep' },
    { t: 'Mark DNFs / DSQs explicitly (not as last place)', s: 'fix' },
    { t: 'Drop sprint & non-championship sessions', s: 'drop' },
    { t: 'Handle mid-season driver swaps', s: 'fix' },
  ];
  const c = { keep: '#19D27C', fix: '#FFB000', drop: '#E10600' } as const;
  return (
    <ul className="space-y-1.5 font-mono text-xs">
      {rows.map((r, i) => (
        <motion.li key={r.t} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="flex items-center gap-3 border border-line bg-graphite px-3 py-2.5">
          <span className="w-10 text-[0.6rem] uppercase" style={{ color: c[r.s as keyof typeof c] }}>{r.s}</span>
          <span className="text-ivory">{r.t}</span>
        </motion.li>
      ))}
    </ul>
  );
}

function SplitDiagram() {
  const seasons = ['2024', '2025', '2026', String(data.season)];
  return (
    <div>
      <div className="grid grid-cols-4 gap-1">
        {seasons.map((s, i) => {
          const kind = i < 2 ? 'train' : i === 2 ? 'valid' : 'forecast';
          const bg = kind === 'train' ? '#14171C' : kind === 'valid' ? '#FFB000' : '#E10600';
          return (
            <motion.div key={s} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }} className="flex h-24 flex-col justify-between border border-line p-2" style={{ background: bg }}>
              <span className={`num text-[0.65rem] ${kind === 'train' ? 'text-steel' : 'text-black'}`}>{s}</span>
              <span className={`font-mono text-[0.55rem] uppercase ${kind === 'train' ? 'text-ivory' : 'text-black'}`}>{kind}</span>
            </motion.div>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-steel">
        2024 history informs 2025 training targets; 2026 is used for model selection, then the selected model is refit before forecasting 2027.
      </p>
    </div>
  );
}

function PointsMap() {
  return (
    <div>
      <div className="flex items-end gap-1">
        {POINTS.map((p, i) => (
          <motion.div key={i} className="flex flex-1 flex-col items-center gap-1" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
            <span className="num text-[0.65rem] text-ivory">{p}</span>
            <motion.span className="w-full" style={{ background: i === 0 ? '#E10600' : '#F2EFE8' }} initial={{ height: 0 }} whileInView={{ height: p * 4 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.05 }} />
            <span className="num text-[0.6rem] text-steel">P{i + 1}</span>
          </motion.div>
        ))}
      </div>
      <p className="mt-4 text-xs text-steel">Predicted order → official points scale (P1–P10). P11 and below score zero. Fastest-lap and sprint points are not modelled.</p>
    </div>
  );
}

/* ---------- stages ---------- */
const STAGES = [
  { k: 'Historical data collection', h: 'Every lap begins with history.', b: 'Race results, driver, constructor and circuit records are joined into one table with a row per driver per race.', v: <FlowDiagram />, todo: 'Confirm data source(s) and season range from the repository.' },
  { k: 'Cleaning & preprocessing', h: 'Clean air.', b: 'Identities are normalised across seasons, retirements are encoded explicitly, and non-championship sessions are removed so the target is consistent.', v: <CleaningVisual />, todo: 'Replace with the exact preprocessing steps in the pipeline.' },
  { k: 'Feature engineering', h: 'Where the speed is made.', b: 'Signals describing recent driver form, constructor strength, circuit characteristics and race context.', v: null, todo: 'Feature list & importances shown are illustrative until exported from the trained model.' },
  { k: 'Model training', h: 'Learning the limit.', b: 'The model learns to rank drivers for an unseen race from these features, trained only on the past.', v: <SplitDiagram />, todo: 'Algorithm, hyper-parameters and training window: pending repository audit.' },
  { k: 'Model evaluation', h: 'Measured, not claimed.', b: '2026 predictions are compared with observed results to select the model.', v: null, todo: 'Metrics will appear here only once real evaluation output is connected.' },
  { k: 'Race prediction', h: 'From score to grid.', b: 'For each race the model scores every driver; scores are sorted into a finishing order and mapped onto the points scale.', v: <PointsMap />, todo: null },
  { k: 'Championship aggregation', h: 'Summed, round by round.', b: 'Projected race points are accumulated across the calendar to produce drivers’ and constructors’ standings. Nothing is predicted at season level directly.', v: null, todo: null },
];

export function Methodology() {
  const { cumulativeByDriver, data, driverStandings, IS_DEMO } = useData();
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const wrap = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start center', 'end center'] });
  const rail = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  const model = data.model;

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);

  const top4 = driverStandings.slice(0, 4);

  return (
    <>
      {/* ===== INTRO ===== */}
      <header className="relative overflow-hidden border-b border-line pt-32 pb-20 md:pt-44 md:pb-28">
        <div className="pointer-events-none absolute inset-0 tech-grid [mask-image:radial-gradient(ellipse_at_30%_40%,black,transparent_75%)]" />
        <div className="relative mx-auto max-w-[1440px] px-5 md:px-10">
          <Eyebrow>Methodology / Model card</Eyebrow>
          <h1 className="display mt-6 text-[clamp(4rem,12vw,12rem)] text-white">
            <RevealLines lines={['The science', <span key="s" className="text-red">of speed.</span>]} />
          </h1>
          <p className="mt-8 max-w-xl text-lg text-ivory/80">From historical race data to predictive motorsport intelligence.</p>
          <div className="mt-10 grid max-w-3xl grid-cols-2 border-l border-t border-line md:grid-cols-4">
            {[
              ['Model', model.name],
              ['Algorithm', model.algorithm],
              ['Training data', model.trainingSeasons],
              ['Target', model.target],
            ].map(([k, v]) => (
              <div key={k as string} className="border-b border-r border-line p-4">
                <p className="label">{k}</p>
                {v ? <p className="mt-2 text-sm text-white">{v}</p> : <p className="mt-2"><Tag kind="missing">Pending audit</Tag></p>}
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* ===== PIPELINE ===== */}
      <div ref={wrap} className="relative mx-auto grid max-w-[1440px] gap-10 px-5 md:px-10 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block">
          <nav aria-label="Pipeline stages" className="sticky top-24 py-16">
            <p className="label mb-6">Pipeline</p>
            <div className="relative pl-5">
              <div className="absolute inset-y-0 left-0 w-px bg-line" />
              <motion.div className="absolute left-0 top-0 w-px bg-red" style={{ height: rail }} />
              <ol className="space-y-4">
                {STAGES.map((s, i) => (
                  <li key={s.k}>
                    <a href={`#stage-${i + 1}`} className={`flex gap-3 font-mono text-xs transition-colors ${active === i ? 'text-white' : 'text-steel hover:text-ivory'}`}>
                      <span className={active === i ? 'text-red' : ''}>0{i + 1}</span>
                      {s.k}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        </aside>

        <div>
          {STAGES.map((s, i) => (
            <section
              key={s.k}
              id={`stage-${i + 1}`}
              data-i={i}
              ref={(el) => { refs.current[i] = el; }}
              className="grid scroll-mt-20 gap-10 border-b border-line py-20 md:py-28 xl:grid-cols-2"
            >
              <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-20%' }} transition={{ duration: 0.8 }}>
                <p className="label text-red">Stage 0{i + 1} · {s.k}</p>
                <h2 className="display mt-4 text-[clamp(2.8rem,5vw,4.5rem)] text-white">{s.h}</h2>
                <p className="mt-5 max-w-md leading-relaxed text-ivory/80">{s.b}</p>
                {IS_DEMO && s.todo && (
                  <p className="mt-6 flex max-w-md items-start gap-3 border-l-2 border-amber pl-3 text-xs leading-relaxed text-amber">
                    <span className="font-mono uppercase tracking-[0.14em]">To confirm</span>
                    <span className="text-amber/80">{s.todo}</span>
                  </p>
                )}
              </motion.div>
              <motion.div initial={reduce ? false : { opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, margin: '-20%' }} transition={{ duration: 0.8, delay: 0.15 }} className="panel self-start p-5 md:p-6">
                {i === 2 ? (
                  <>
                    <div className="mb-4 flex items-center justify-between">
                      <p className="label text-ivory">Feature importance</p>
                      <Tag kind="historical">Feature list</Tag>
                    </div>
                    <ul className="space-y-2.5">
                      {model.features.map((f, j) => (
                        <motion.li key={f.feature} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: j * 0.05 }}>
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="text-ivory">{f.feature}</span>
                            <span className="num text-steel">Importance not exported</span>
                          </div>
                          <div className="h-1.5 bg-white/5">
                            <motion.div className="h-full" style={{ background: GROUP_COLOR[f.group] }} initial={{ width: 0 }} whileInView={{ width: `${(f.importance / 0.21) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.8, delay: j * 0.05 }} />
                          </div>
                        </motion.li>
                      ))}
                    </ul>
                    <div className="mt-5 flex flex-wrap gap-4 font-mono text-[0.65rem] text-steel">
                      {Object.entries(GROUP_COLOR).map(([g, c]) => (
                        <span key={g} className="flex items-center gap-2 capitalize"><span className="h-2 w-2" style={{ background: c }} />{g}</span>
                      ))}
                    </div>
                  </>
                ) : i === 4 ? (
                  <>
                    <div className="mb-4 flex items-center justify-between">
                      <p className="label text-ivory">Evaluation · 2026 backtest</p>
                      <Tag kind="historical">Model selection</Tag>
                    </div>
                    <div className="grid grid-cols-2 gap-px bg-line">
                      {model.evaluation.map((m) => (
                        <div key={m.label} className="hatch bg-panel p-4">
                          <p className="label">{m.label}</p>
                          <p className="num mt-3 text-3xl text-white">{m.value ?? '—.——'}</p>
                          <p className="mt-2 text-[0.68rem] text-steel">{m.note}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-4 text-xs text-steel">2026 was used for model selection, not independent final validation.</p>
                  </>
                ) : i === 6 ? (
                  <>
                    <div className="mb-4 flex items-center justify-between">
                      <p className="label text-ivory">Σ projected points · top 4</p>
                      {IS_DEMO && <Tag kind="demo" />}
                    </div>
                    <LineChart
                      title="Cumulative projected points for the top four drivers"
                      xLabels={data.circuits.map((c) => `R${c.round}`)}
                      series={top4.map((s) => ({ id: s.driver.id, label: s.driver.code, color: s.team.color, values: cumulativeByDriver[s.driver.id] }))}
                      height={240}
                      valueSuffix=" pts"
                    />
                    <p className="mt-3 font-mono text-xs text-steel">standing(d) = Σ<sub>r</sub> points(predicted_position(d, r))</p>
                  </>
                ) : (
                  s.v
                )}
              </motion.div>
            </section>
          ))}
        </div>
      </div>

      {/* ===== LIMITATIONS ===== */}
      <section className="border-b border-line bg-panel">
        <div className="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28">
          <Eyebrow index="!">Read before trusting</Eyebrow>
          <h2 className="display mt-4 text-[clamp(3rem,6vw,5.5rem)] text-white">Limits of the model.</h2>
          <div className="mt-12 grid gap-px bg-line md:grid-cols-2 xl:grid-cols-3">
            {[
              ['Backtests ≠ forecasts', 'Historical validation predicts races whose context (cars, line-ups) is known. A preseason forecast does not have that information.'],
              ['Regulation changes', 'New technical rules can reset the competitive order. Past constructor form may carry little signal after a reset.'],
              ['Line-up uncertainty', 'Future driver seats are treated as an input, not a prediction. Unconfirmed line-ups are not presented as fact.'],
              ['Randomness', 'Crashes, weather, safety cars and penalties are largely unpredictable and are not modelled race by race.'],
              ['Point estimates only', 'The current output is a single predicted order. Without calibrated uncertainty, treat it as the one deterministic scenario, not a certainty.'],
              ['No live data', 'Nothing in APEX is real-time telemetry. All values are model outputs or historical records and are labelled as such.'],
            ].map(([h, b]) => (
              <div key={h} className="bg-panel p-6 md:p-8">
                <h3 className="display text-3xl text-white">{h}</h3>
                <p className="mt-3 text-sm leading-relaxed text-steel">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
