'use client';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import type { MotionValue } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CarStage, useSceneControl } from '@/components/three/CarStage';
import { ApexButton, Eyebrow, RevealLines } from '@/components/ui/primitives';
import { IntroOverlay } from './IntroOverlay';

const SESSION_KEY = 'apex:intro-played';

const STATIONS = [
  {
    k: 'Front wing',
    title: 'First contact with the air.',
    body: 'A multi-element wing that turns airflow around the front tyres and conditions everything downstream.',
    parallel: 'Data ingestion — every prediction is shaped by what enters first.',
  },
  {
    k: 'Survival cell & halo',
    title: 'Built around the driver.',
    body: 'A carbon monocoque and titanium halo define the safe envelope the rest of the car is engineered around.',
    parallel: 'Validation — guard-rails that keep outputs inside known limits.',
  },
  {
    k: 'Sidepods & floor',
    title: 'Where the speed is made.',
    body: 'Ground-effect tunnels under the floor generate most of the downforce; the sidepods package cooling.',
    parallel: 'Feature engineering — the unseen work that produces performance.',
  },
  {
    k: 'Rear wing',
    title: 'Balance at the limit.',
    body: 'The rear wing trims the car’s aero balance; its upper flap opens to shed drag on the straights.',
    parallel: 'Calibration — balancing confidence against reality.',
  },
];

function StationCard({ i, progress }: { i: number; progress: MotionValue<number> }) {
  const n = STATIONS.length;
  const c = (i + 1) / n;
  const last = i === n - 1;
  const opacity = useTransform(progress, last ? [c - 0.12, c - 0.05, 1] : [c - 0.12, c - 0.05, c + 0.05, c + 0.12], last ? [0, 1, 1] : [0, 1, 1, 0]);
  const y = useTransform(progress, [c - 0.12, c - 0.05], [30, 0]);
  const s = STATIONS[i];
  return (
    <motion.div style={{ opacity, y }} className="absolute bottom-24 left-5 right-5 max-w-md md:bottom-auto md:left-10 md:top-1/2 md:-translate-y-1/2">
      <div className="cut border border-line bg-carbon/85 p-6 backdrop-blur-md md:p-8">
        <div className="flex items-center justify-between">
          <span className="label text-red">0{i + 1} / 0{n}</span>
          <span className="label">{s.k}</span>
        </div>
        <h3 className="display mt-5 text-5xl text-white md:text-6xl">{s.title}</h3>
        <p className="mt-4 text-sm leading-relaxed text-ivory/80">{s.body}</p>
        <div className="mt-6 border-t border-line pt-4">
          <p className="label mb-2 text-steel">Model parallel</p>
          <p className="text-sm text-ivory">{s.parallel}</p>
        </div>
      </div>
    </motion.div>
  );
}

export function HomeExperience() {
  const control = useSceneControl();
  const story = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: story, offset: ['start start', 'end end'] });
  const [phase, setPhase] = useState<'boot' | 'intro' | 'live'>('boot');
  const [started, setStarted] = useState(false);
  const [auto, setAuto] = useState(true);
  const [p, setP] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', setP);

  const heroOpacity = useTransform(scrollYProgress, [0, 0.06], [1, 0]);
  const heroY = useTransform(scrollYProgress, [0, 0.08], [0, -60]);
  const railFill = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  const finish = useCallback((skipped: boolean) => {
    if (control.current) control.current.skipped = control.current.skipped || skipped;
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch {}
    setPhase('live');
    window.dispatchEvent(new CustomEvent('apex:intro', { detail: false }));
  }, [control]);

  // Decide whether to play the intro (once per session, never with reduced motion)
  useEffect(() => {
    let played = false;
    try { played = sessionStorage.getItem(SESSION_KEY) === '1'; } catch {}
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (played || reduce || window.scrollY > 10) {
      control.current.skipped = true;
      setPhase('live');
      return;
    }
    setPhase('intro');
    window.dispatchEvent(new CustomEvent('apex:intro', { detail: true }));
    const safety = setTimeout(() => !control.current.introStart && finish(true), 3500);
    return () => clearTimeout(safety);
  }, [control, finish]);

  // scrolling (or touching) during the intro skips it — never block the product
  useEffect(() => {
    if (phase !== 'intro') return;
    const skip = () => finish(true);
    window.addEventListener('wheel', skip, { passive: true, once: true });
    window.addEventListener('touchmove', skip, { passive: true, once: true });
    return () => {
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchmove', skip);
    };
  }, [phase, finish]);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onReady = useCallback(() => {
    if (phaseRef.current !== 'intro' || control.current.skipped) return;
    control.current.introStart = performance.now();
    setStarted(true);
    setTimeout(() => phaseRef.current === 'intro' && finish(false), 4100);
  }, [control, finish]);

  const rotate = (dir: number) => { control.current.yawTarget += dir * (Math.PI / 4); };
  const toggleAuto = () => { control.current.autoRotate = !control.current.autoRotate; setAuto(control.current.autoRotate); };
  const live = phase === 'live';

  return (
    <>
      <IntroOverlay show={phase !== 'live'} started={started} onSkip={() => finish(true)} />

      {/* ===== HERO + ENGINEERING STORY (sticky 3D) ===== */}
      <section ref={story} className="relative h-[520vh]" aria-label="APEX-01 engineering story">
        <div className="sticky top-0 h-[100svh] overflow-hidden bg-carbon">
          <CarStage progress={scrollYProgress} control={control} onReady={onReady} onUnavailable={() => finish(true)} interactive={p < 0.04} />
          <div className="pointer-events-none absolute inset-0 tech-grid opacity-40 [mask-image:radial-gradient(ellipse_at_70%_60%,black,transparent_70%)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-carbon to-transparent" />

          {/* hero copy */}
          <motion.div style={{ opacity: heroOpacity, y: heroY }} className="pointer-events-none absolute inset-0 mx-auto flex max-w-[1440px] flex-col justify-end px-5 pb-28 md:justify-center md:px-10 md:pb-0">
            <div className="pointer-events-auto max-w-3xl">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: live ? 1 : 0 }} transition={{ delay: 0.1 }}>
                <Eyebrow>Formula 1 / Predictive intelligence</Eyebrow>
              </motion.div>
              <h1 className="display mt-6 text-[clamp(4rem,8.6vw,8.75rem)] text-white">
                <RevealLines play={live} delay={0.15} lines={['Engineered', 'for', <span key="s" className="text-red">Speed.</span>]} />
              </h1>
              <motion.p
                className="mt-6 max-w-md text-base leading-relaxed text-ivory/80 md:text-lg"
                initial={{ opacity: 0, y: 12 }}
                animate={live ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: 0.55, duration: 0.7 }}
              >
                Explore the future of Formula 1 through machine learning, predictive race intelligence, and championship forecasting.
              </motion.p>
              <motion.div className="mt-9 flex flex-wrap gap-3" initial={{ opacity: 0, y: 12 }} animate={live ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.7, duration: 0.7 }}>
                <ApexButton href="/race-control">Enter Race Control</ApexButton>
                <ApexButton href="/methodology" variant="ghost">Explore the model</ApexButton>
              </motion.div>
            </div>
          </motion.div>

          {/* hero annotations + rotation controls */}
          <motion.div style={{ opacity: heroOpacity }} className="pointer-events-none absolute inset-0 hidden md:block">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: live ? 1 : 0 }} transition={{ delay: 1 }} className="absolute right-10 top-28 text-right">
              <p className="label">Concept vehicle</p>
              <p className="display mt-1 text-3xl text-white">APEX-01</p>
              <p className="label mt-2 text-amber">Procedural study · placeholder asset</p>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: live ? 1 : 0 }} transition={{ delay: 1.1 }} className="pointer-events-auto absolute bottom-10 right-10 flex items-center gap-2">
              <span className="label mr-3">Drag to rotate</span>
              <button aria-label="Rotate left" onClick={() => rotate(-1)} className="h-10 w-10 border border-line bg-carbon/60 text-ivory hover:border-red hover:text-red">⟲</button>
              <button aria-label={auto ? 'Pause auto-rotation' : 'Resume auto-rotation'} aria-pressed={auto} onClick={toggleAuto} className="h-10 w-10 border border-line bg-carbon/60 font-mono text-xs text-ivory hover:border-red hover:text-red">
                {auto ? '❚❚' : '▶'}
              </button>
              <button aria-label="Rotate right" onClick={() => rotate(1)} className="h-10 w-10 border border-line bg-carbon/60 text-ivory hover:border-red hover:text-red">⟳</button>
            </motion.div>
          </motion.div>

          {/* scroll cue */}
          <motion.div style={{ opacity: heroOpacity }} className="pointer-events-none absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex">
            <span className="label">Scroll to inspect</span>
            <span className="relative h-10 w-px overflow-hidden bg-line">
              <span className="absolute inset-x-0 top-0 h-1/3 bg-red motion-safe:animate-[scanY_1.6s_linear_infinite]" />
            </span>
          </motion.div>

          {/* engineering stations */}
          {live && STATIONS.map((_, i) => <StationCard key={i} i={i} progress={scrollYProgress} />)}

          {/* progress rail */}
          <div className="absolute right-5 top-1/2 hidden h-56 -translate-y-1/2 md:right-10 md:block" aria-hidden>
            <div className="relative h-full w-px bg-line">
              <motion.div className="absolute inset-x-0 top-0 bg-red" style={{ height: railFill }} />
            </div>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="absolute -left-[3px] h-[7px] w-[7px] rotate-45 border border-line bg-carbon" style={{ top: `calc(${i * 25}% - 3px)`, background: p >= i * 0.25 - 0.01 ? '#E10600' : '#050505' }} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
