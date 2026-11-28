'use client';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import type { DriverStanding } from '@/data';
import { DriverPortrait } from './DriverPortrait';

/**
 * Collectible-style driver card (Direction C). `size="hero"` is used on the
 * championship podium; `size="gallery"` in the driver gallery.
 */
export function DriverCard({
  s,
  size = 'gallery',
  highlight = false,
  href,
}: {
  s: DriverStanding;
  size?: 'gallery' | 'hero';
  highlight?: boolean;
  href?: string;
}) {
  const reduce = useReducedMotion();
  const { driver: d, team } = s;
  const dark = team.ink === '#050505';
  const body = (
    <motion.article
      whileHover={reduce ? undefined : 'hover'}
      initial="rest"
      animate="rest"
      className={`group relative isolate overflow-hidden cut ${size === 'hero' ? 'aspect-[3/4]' : 'aspect-[4/5]'} ${highlight ? 'ring-2 ring-red' : ''}`}
      style={{ background: `linear-gradient(160deg, ${team.color} 0%, ${team.accent} 78%)` }}
    >
      {/* moving diagonal sheen */}
      <motion.div
        aria-hidden
        className="absolute inset-0 -z-0"
        style={{ background: 'repeating-linear-gradient(115deg, rgb(255 255 255 / 0.07) 0 2px, transparent 2px 22px)' }}
        variants={{ rest: { x: 0 }, hover: { x: 40 } }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      />
      {/* oversized number */}
      <span
        aria-hidden
        className={`display absolute -right-2 top-1 select-none leading-none ${size === 'hero' ? 'text-[13rem]' : 'text-[9rem]'}`}
        style={{ color: dark ? 'rgb(0 0 0 / 0.16)' : 'rgb(255 255 255 / 0.16)' }}
      >
        {d.number || "—"}
      </span>
      <motion.div
        className="absolute inset-x-0 bottom-0 h-[82%]"
        variants={{ rest: { scale: 1, y: 0 }, hover: { scale: 1.04, y: -6 } }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <DriverPortrait driver={d} team={team} className="h-full w-full" />
      </motion.div>
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />

      {/* header */}
      <div className="absolute left-4 top-4 flex items-center gap-2">
        <span className="num bg-black/80 px-2 py-1 text-xs text-white">P{s.rank}</span>
        <span className={`font-mono text-[0.62rem] uppercase tracking-[0.16em] ${dark ? 'text-black/75' : 'text-white/80'}`}>{team.shortName}</span>
      </div>

      {/* footer */}
      <div className="absolute inset-x-4 bottom-4">
        <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-white/70">{d.firstName}</p>
        <h3 className={`display text-white ${size === 'hero' ? 'text-6xl' : 'text-4xl'}`}>{d.lastName}</h3>
        <div className="mt-3 flex items-end justify-between border-t border-white/20 pt-3">
          <div>
            <p className="label text-white/60">Proj. points</p>
            <p className={`num text-white ${size === 'hero' ? 'text-3xl' : 'text-xl'}`}>{s.points}</p>
          </div>
          <motion.div
            className="text-right"
            variants={{ rest: { opacity: 0, y: 8 }, hover: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.3 }}
          >
            <p className="label text-white/60">Wins · Pods</p>
            <p className="num text-white">{s.wins} · {s.podiums}</p>
          </motion.div>
        </div>
      </div>
      {href && (
        <motion.span
          className="absolute right-4 top-4 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-white"
          variants={{ rest: { opacity: 0, x: -6 }, hover: { opacity: 1, x: 0 } }}
        >
          Profile →
        </motion.span>
      )}
    </motion.article>
  );
  return href ? (
    <Link href={href} className="block focus-visible:outline-offset-4" aria-label={`${d.firstName} ${d.lastName} profile`}>
      {body}
    </Link>
  ) : (
    body
  );
}
