'use client';
import { motion, useReducedMotion } from 'motion/react';

export interface BarItem {
  id: string;
  label: string;
  sub?: string;
  value: number;
  color: string;
  active?: boolean;
}

/** Horizontal bar list — compact, legible, animates between datasets. */
export function BarList({
  items,
  max,
  suffix = '',
  title,
  onSelect,
  invert = false,
}: {
  items: BarItem[];
  max?: number;
  suffix?: string;
  title: string;
  onSelect?: (id: string) => void;
  /** smaller is better (e.g. avg finish) → longer bar */
  invert?: boolean;
}) {
  const reduce = useReducedMotion();
  const top = max ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <ul aria-label={title} className="space-y-1.5">
      {items.map((it) => {
        const frac = invert ? (top - it.value + 1) / top : it.value / top;
        const Comp = onSelect ? 'button' : 'div';
        return (
          <li key={it.id}>
            <Comp
              {...(onSelect ? { onClick: () => onSelect(it.id), 'aria-pressed': !!it.active } : {})}
              className={`group grid w-full grid-cols-[3.2rem_1fr_3rem] items-center gap-3 text-left ${onSelect ? 'cursor-pointer' : ''}`}
            >
              <span className={`font-mono text-xs ${it.active ? 'text-white' : 'text-steel group-hover:text-ivory'}`}>{it.label}</span>
              <span className="relative h-5 bg-white/[0.03]">
                <motion.span
                  className="absolute inset-y-0 left-0"
                  style={{ background: it.color, opacity: it.active ? 1 : 0.7 }}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%` }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
                {it.active && <span className="absolute inset-0 ring-1 ring-inset ring-white/70" />}
              </span>
              <span className="num text-right text-xs text-ivory">
                {it.value}
                {suffix}
              </span>
            </Comp>
          </li>
        );
      })}
    </ul>
  );
}
