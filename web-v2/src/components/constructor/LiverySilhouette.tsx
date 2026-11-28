import type { Constructor } from '@/data';

/** Side-profile car illustration in a team's colours. Placeholder for licensed car imagery. */
export function LiverySilhouette({ team, className = '' }: { team: Constructor; className?: string }) {
  const id = `liv-${team.id}`;
  return (
    <svg viewBox="0 0 1200 360" className={className} role="img" aria-label={`${team.name} car illustration (placeholder)`}>
      <defs>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={team.color} />
          <stop offset="1" stopColor={team.accent} />
        </linearGradient>
        <linearGradient id={`${id}-sheen`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-sh`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.9" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="610" cy="318" rx="560" ry="22" fill={`url(#${id}-sh)`} />
      {/* rear wing */}
      <path d="M58 92 h132 l8 18 h-132z" fill="#0d0d0f" />
      <path d="M66 112 h118 l4 10 h-118z" fill={team.color} />
      <path d="M86 122 h26 v150 h-26z" fill="#141518" />
      {/* floor */}
      <path d="M120 286 L1080 278 L1150 288 L1100 298 L130 300 Z" fill="#0d0d0f" />
      {/* body */}
      <path d="M118 282 L126 214 L300 190 L430 140 L520 128 L560 166 L700 182 L860 208 L1050 248 L1136 272 L1140 286 L300 292 Z" fill={`url(#${id}-b)`} />
      <path d="M300 198 L430 150 L700 190 L860 216 L1040 252 L860 226 L700 204 L430 166 Z" fill={`url(#${id}-sheen)`} opacity="0.5" />
      {/* sidepod inlet + stripe */}
      <path d="M560 200 L640 204 L630 250 L560 250 Z" fill="#050505" opacity="0.85" />
      <path d="M300 250 L1040 262 L1046 270 L300 262 Z" fill={team.ink === '#FFFFFF' ? '#ffffff' : '#050505'} opacity="0.55" />
      {/* engine cover fin */}
      <path d="M200 196 L430 142 L440 150 L230 204 Z" fill={team.accent} />
      {/* halo + helmet */}
      <path d="M520 140 q50 -34 118 6" stroke="#2b2d31" strokeWidth="9" fill="none" />
      <circle cx="560" cy="160" r="22" fill="#F2EFE8" />
      <path d="M548 156 h26 v8 h-26z" fill="#050505" />
      {/* front wing */}
      <path d="M1000 288 h176 l-6 14 h-176z" fill="#0d0d0f" />
      <path d="M1040 278 h120 l-4 8 h-120z" fill={team.color} />
      {/* wheels */}
      {[232, 930].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="272" r="80" fill="#0b0b0d" />
          <circle cx={cx} cy="272" r="52" fill="#18191c" />
          <circle cx={cx} cy="272" r="64" stroke={team.color} strokeWidth="2.5" fill="none" />
          <circle cx={cx} cy="272" r="8" fill="#2b2d31" />
        </g>
      ))}
    </svg>
  );
}
