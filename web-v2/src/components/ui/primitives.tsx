'use client';
import Link from 'next/link';
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';
import type { ComponentProps, ReactNode } from 'react';

/* ---------- Wordmark ---------- */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-end gap-[0.12em] font-display text-[1.6rem] font-black italic leading-none tracking-tight ${className}`}>
      <svg viewBox="0 0 24 20" className="h-[0.78em] w-auto -translate-y-[0.06em]" aria-hidden>
        <path d="M2 20 L12 0 L22 20 L16.5 20 L12 10.5 L7.5 20 Z" fill="#E10600" />
      </svg>
      <span>APEX</span>
    </span>
  );
}

/* ---------- Section label: "01 / FORMULA 1" ---------- */
export function Eyebrow({ children, index, className = '' }: { children: ReactNode; index?: string; className?: string }) {
  return (
    <div className={`label flex items-center gap-3 ${className}`}>
      <span className="h-px w-6 bg-red" />
      {index && <span className="text-red">{index}</span>}
      <span>{children}</span>
    </div>
  );
}

/* ---------- Buttons ---------- */
type BtnProps = { href: string; children: ReactNode; variant?: 'primary' | 'ghost' } & Omit<ComponentProps<typeof Link>, 'href'>;
export function ApexButton({ href, children, variant = 'primary', className = '', ...rest }: BtnProps) {
  const base =
    'group relative inline-flex items-center gap-3 px-6 py-3.5 font-mono text-[0.72rem] font-semibold uppercase tracking-[0.18em] transition-colors duration-300 skew-btn';
  const styles =
    variant === 'primary'
      ? 'bg-red text-white hover:bg-white hover:text-carbon'
      : 'bg-white/5 text-ivory hover:bg-white/12 ring-1 ring-inset ring-white/15';
  return (
    <Link href={href} className={`${base} ${styles} ${className}`} {...rest}>
      <span>{children}</span>
      <svg viewBox="0 0 20 10" className="h-2.5 w-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden>
        <path d="M0 5 H18 M13 0.5 L18 5 L13 9.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
      </svg>
    </Link>
  );
}

/* ---------- Provenance tags ---------- */
export function Tag({ kind, children }: { kind: 'demo' | 'forecast' | 'historical' | 'missing'; children?: ReactNode }) {
  const map = {
    demo: 'text-amber ring-amber/40 bg-amber/10',
    forecast: 'text-ivory ring-white/25 bg-white/5',
    historical: 'text-steel ring-steel/40 bg-steel/10',
    missing: 'text-steel ring-line hatch',
  } as const;
  const text = { demo: 'Demo data', forecast: 'Forecast', historical: 'Historical', missing: 'Not connected' }[kind];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-1 font-mono text-[0.6rem] font-medium uppercase tracking-[0.16em] ring-1 ring-inset ${map[kind]}`}>
      {kind === 'forecast' && <span className="h-1.5 w-1.5 rotate-45 bg-red" />}
      {children ?? text}
    </span>
  );
}

/* ---------- Animated counter ---------- */
export function Counter({ value, decimals = 0, className = '' }: { value: number; decimals?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const text = useTransform(mv, (v) => v.toFixed(decimals));
  useEffect(() => {
    if (!inView) return;
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1] });
    return c.stop;
  }, [inView, value, reduce, mv]);
  return <motion.span ref={ref} className={`num ${className}`}>{text}</motion.span>;
}

/* ---------- Staggered headline reveal ---------- */
export function RevealLines({ lines, className = '', delay = 0, play = true }: { lines: ReactNode[]; className?: string; delay?: number; play?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <span className={className}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em] pr-[0.1em]">
          <motion.span
            className="block"
            initial={reduce ? false : { y: '105%' }}
            animate={play ? { y: '0%' } : undefined}
            transition={{ duration: 0.9, delay: delay + i * 0.09, ease: [0.22, 1, 0.36, 1] }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/* ---------- Fade-in on scroll ---------- */
export function InView({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-12% 0px' }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Team colour chip ---------- */
export function TeamBar({ color, className = '' }: { color: string; className?: string }) {
  return <span className={`inline-block w-[3px] self-stretch ${className}`} style={{ background: color }} aria-hidden />;
}

/* ---------- Page header used on analytical pages ---------- */
export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="relative border-b border-line pt-28 pb-10 md:pt-32">
      <div className="pointer-events-none absolute inset-0 tech-grid opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-6 px-5 md:flex-row md:items-end md:justify-between md:px-10">
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="display mt-4 text-[clamp(3.2rem,9vw,8.5rem)] text-white">{title}</h1>
        </div>
        {children && <div className="flex flex-wrap items-center gap-3 md:pb-3">{children}</div>}
      </div>
    </header>
  );
}
