'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

/** HUD layered over the 3D intro: timer, wordmark, progress bar and skip control. */
export function IntroOverlay({ show, started, onSkip }: { show: boolean; started: boolean; onSkip: () => void }) {
  const [ms, setMs] = useState(0);
  const skipRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (show) skipRef.current?.focus({ preventScroll: true });
  }, [show]);
  useEffect(() => {
    if (!started || !show) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      setMs(Math.min(4000, performance.now() - t0));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [started, show]);

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => (e.key === 'Escape' || e.key === 'Enter') && onSkip();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, onSkip]);

  const s = ms / 1000;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[70] select-none"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          role="dialog"
          aria-label="Intro animation"
        >
          {/* blackout that lifts during ignition */}
          <motion.div className="absolute inset-0 bg-carbon" initial={{ opacity: 1 }} animate={{ opacity: started ? 0 : 1 }} transition={{ duration: 1.1, ease: 'easeIn' }} />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#050505_85%)]" />

          {/* HUD */}
          <div className="absolute left-5 top-6 md:left-10">
            <p className="label text-steel">APEX / System init</p>
            <p className="num mt-2 text-2xl text-white">
              {Math.floor(s).toString().padStart(2, '0')}:{(ms % 1000).toFixed(0).padStart(3, '0')}
            </p>
          </div>
          <div className="absolute right-5 top-6 text-right md:right-10">
            <p className="label">{s < 1 ? 'Ignition' : s < 2 ? 'Reveal' : s < 4 ? 'Rotation' : 'Ready'}</p>
            <div className="mt-2 flex justify-end gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="h-2.5 w-2.5 rounded-full transition-colors duration-150" style={{ background: s > i * 0.75 + 0.3 ? '#E10600' : '#292D33' }} />
              ))}
            </div>
          </div>

          {/* wordmark */}
          <div className="pointer-events-none absolute inset-x-0 top-[16%] flex flex-col items-center">
            <motion.h2
              className="display text-[clamp(5rem,16vw,15rem)] text-white"
              initial={{ opacity: 0, letterSpacing: '0.4em', filter: 'blur(12px)' }}
              animate={s > 1 ? { opacity: s > 3.4 ? 0 : 1, letterSpacing: '0.02em', filter: 'blur(0px)' } : {}}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              APEX
            </motion.h2>
            <motion.p
              className="label mt-2 text-ivory"
              initial={{ opacity: 0 }}
              animate={{ opacity: s > 2 && s < 3.4 ? 1 : 0 }}
            >
              Intelligence at the limit
            </motion.p>
          </div>

          {/* progress */}
          <div className="absolute inset-x-5 bottom-8 flex items-center gap-6 md:inset-x-10">
            <div className="relative h-px flex-1 bg-line">
              <div className="absolute inset-y-0 left-0 bg-red" style={{ width: `${(ms / 4000) * 100}%` }} />
            </div>
            <button
              ref={skipRef}
              onClick={onSkip}
              className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-ivory hover:text-red focus-visible:text-red"
            >
              Skip intro ›
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
