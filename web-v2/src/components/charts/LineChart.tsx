'use client';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useSize } from './useSize';

export interface Series {
  id: string;
  label: string;
  color: string;
  values: number[];
  dashed?: boolean;
}

/**
 * Multi-series line chart with a hover crosshair. `invert` puts low values at the
 * top (used for finishing positions). Includes an sr-only data table.
 */
export function LineChart({
  series,
  xLabels,
  height = 280,
  invert = false,
  domain,
  highlightIndex,
  valueSuffix = '',
  title,
  onHoverIndex,
}: {
  series: Series[];
  xLabels: string[];
  height?: number;
  invert?: boolean;
  domain?: [number, number];
  highlightIndex?: number;
  valueSuffix?: string;
  title: string;
  onHoverIndex?: (i: number | null) => void;
}) {
  const [ref, { width }] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const pad = { l: 40, r: 16, t: 14, b: 28 };
  const w = Math.max(0, width - pad.l - pad.r);
  const h = height - pad.t - pad.b;
  const n = xLabels.length;

  const [lo, hi] = useMemo(() => {
    if (domain) return domain;
    const all = series.flatMap((s) => s.values);
    return [Math.min(0, ...all), Math.max(...all, 1)];
  }, [series, domain]);

  const x = (i: number) => pad.l + (n <= 1 ? 0 : (i / (n - 1)) * w);
  const y = (v: number) => {
    const t = (v - lo) / (hi - lo || 1);
    return pad.t + (invert ? t : 1 - t) * h;
  };
  const ticks = useMemo(() => {
    const out: number[] = [];
    const step = niceStep((hi - lo) / 4);
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(4));
    return out;
  }, [lo, hi]);

  const setH = (i: number | null) => {
    setHover(i);
    onHoverIndex?.(i);
  };

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={title}
          onMouseLeave={() => setH(null)}
          onMouseMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left - pad.l) / (w || 1)) * (n - 1));
            setH(Math.max(0, Math.min(n - 1, i)));
          }}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={pad.l + w} y1={y(t)} y2={y(t)} stroke="#292D33" strokeDasharray="2 4" />
              <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-steel font-mono text-[10px]">
                {t}
              </text>
            </g>
          ))}
          {xLabels.map((l, i) =>
            n <= 12 || i % Math.ceil(n / 12) === 0 || i === n - 1 ? (
              <text key={i} x={x(i)} y={height - 8} textAnchor="middle" className="fill-steel font-mono text-[10px]">
                {l}
              </text>
            ) : null,
          )}
          {highlightIndex != null && <rect x={x(highlightIndex) - 6} y={pad.t} width={12} height={h} fill="#E10600" opacity={0.12} />}
          {series.map((s) => {
            const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
            return (
              <motion.path
                key={s.id + d.length}
                d={d}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dashed ? '5 5' : undefined}
                strokeLinejoin="round"
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1, d }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            );
          })}
          {hover != null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + h} stroke="#F2EFE8" strokeOpacity={0.4} />
              {series.map((s) => (
                <circle key={s.id} cx={x(hover)} cy={y(s.values[hover])} r={4} fill="#050505" stroke={s.color} strokeWidth={2} />
              ))}
            </g>
          )}
        </svg>
      )}
      {hover != null && width > 0 && (
        <div
          className="pointer-events-none absolute top-2 z-10 min-w-36 border border-line bg-carbon/95 px-3 py-2"
          style={{ left: Math.min(x(hover) + 12, width - 160) }}
        >
          <p className="label mb-1.5 text-ivory">{xLabels[hover]}</p>
          {[...series]
            .sort((a, b) => (invert ? a.values[hover] - b.values[hover] : b.values[hover] - a.values[hover]))
            .map((s) => (
              <p key={s.id} className="flex items-center justify-between gap-4 font-mono text-xs">
                <span className="flex items-center gap-2 text-steel">
                  <span className="h-2 w-2" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="text-white">
                  {s.values[hover]}
                  {valueSuffix}
                </span>
              </p>
            ))}
        </div>
      )}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Point</th>
            {series.map((s) => (
              <th key={s.id}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {xLabels.map((l, i) => (
            <tr key={i}>
              <th>{l}</th>
              {series.map((s) => (
                <td key={s.id}>{s.values[i]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
}
