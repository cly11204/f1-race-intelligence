'use client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Circuit } from '@/data';

/** Real circuit outline, redrawn with a "pen" animation whenever the circuit changes. */
export function CircuitMap({ circuit, className = '', accent = '#E10600', showStart = true }: { circuit: Circuit; className?: string; accent?: string; showStart?: boolean }) {
  const reduce = useReducedMotion();
  if (!circuit.path) return <div className={className}>Circuit outline not connected</div>;
  return (
    <svg viewBox="0 0 1000 1000" className={className} role="img" aria-label={`${circuit.circuit} track outline`}>
      <defs>
        <filter id="trk-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>
      <AnimatePresence mode="wait">
        <motion.g key={circuit.slug} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <path d={circuit.path} fill="none" stroke="#292D33" strokeWidth="26" strokeLinejoin="round" strokeLinecap="round" />
          <motion.path
            d={circuit.path}
            fill="none"
            stroke={accent}
            strokeWidth="14"
            strokeLinejoin="round"
            filter="url(#trk-glow)"
            opacity={0.55}
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1] }}
          />
          <motion.path
            d={circuit.path}
            fill="none"
            stroke="#F2EFE8"
            strokeWidth="5"
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.6, ease: [0.65, 0, 0.35, 1] }}
          />
          {showStart && (
            <motion.g initial={reduce ? false : { opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.5 }} style={{ transformOrigin: `${circuit.start[0]}px ${circuit.start[1]}px` }}>
              <circle cx={circuit.start[0]} cy={circuit.start[1]} r="22" fill="none" stroke={accent} strokeWidth="3" />
              <circle cx={circuit.start[0]} cy={circuit.start[1]} r="9" fill={accent} />
            </motion.g>
          )}
        </motion.g>
      </AnimatePresence>
    </svg>
  );
}
