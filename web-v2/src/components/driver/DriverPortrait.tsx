import type { Constructor, Driver } from '@/data';

/**
 * Portrait PLACEHOLDER — a helmeted driver silhouette in team colours, used until
 * licensed driver photography is supplied (see docs/ASSETS.md). Swap for <Image/>.
 */
export function DriverPortrait({ driver, team, className = '' }: { driver: Driver; team: Constructor; className?: string }) {
  const id = `p-${driver.id}`;
  const light = team.ink === '#050505';
  return (
    <svg viewBox="0 0 300 360" className={className} role="img" aria-label={`${driver.firstName} ${driver.lastName} — portrait placeholder`} preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id={`${id}-suit`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={team.color} />
          <stop offset="1" stopColor={team.accent} />
        </linearGradient>
        <radialGradient id={`${id}-shell`} cx="0.68" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#d9d6cf" />
          <stop offset="1" stopColor="#2a2b2f" />
        </radialGradient>
        <linearGradient id={`${id}-visor`} x1="0" x2="1">
          <stop offset="0" stopColor="#050505" />
          <stop offset="0.6" stopColor="#1b1c20" />
          <stop offset="0.85" stopColor={team.color} stopOpacity="0.7" />
          <stop offset="1" stopColor="#050505" />
        </linearGradient>
        <clipPath id={`${id}-hc`}>
          <path d="M84 168 C 80 92, 132 62, 168 66 C 214 70, 230 112, 226 160 C 224 196, 214 222, 196 232 L 108 232 C 92 222, 86 196, 84 168 Z" />
        </clipPath>
      </defs>
      {/* shoulders / race suit */}
      <path d="M14 360 C 22 292, 66 262, 118 252 L 184 252 C 236 262, 278 292, 286 360 Z" fill={`url(#${id}-suit)`} />
      <path d="M30 336 L270 304" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="12" />
      <path d="M118 252 L150 300 L184 252" fill="none" stroke={light ? '#050505' : '#ffffff'} strokeOpacity="0.45" strokeWidth="3" />
      {/* HANS / collar */}
      <path d="M104 240 C 120 226, 182 226, 198 240 L 206 262 L 96 262 Z" fill="#111214" />
      {/* helmet shell */}
      <g clipPath={`url(#${id}-hc)`}>
        <rect x="70" y="50" width="170" height="200" fill={`url(#${id}-shell)`} />
        {/* livery stripes */}
        <path d="M70 120 C 140 90, 200 96, 240 118 L 240 132 C 200 112, 140 106, 70 136 Z" fill={team.color} />
        <path d="M70 200 L 240 186 L 240 250 L 70 250 Z" fill={team.color} opacity="0.9" />
        <path d="M150 50 L 162 50 L 162 120 L 150 122 Z" fill={team.accent} opacity="0.8" />
      </g>
      {/* visor */}
      <path d="M96 150 C 120 136, 200 134, 226 146 L 224 178 C 196 172, 124 174, 100 184 Z" fill={`url(#${id}-visor)`} />
      <path d="M104 152 C 140 142, 190 140, 222 148" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2" fill="none" />
      {/* chin vent */}
      <path d="M150 210 h40 v6 h-40z M152 220 h34 v5 h-34z" fill="#050505" opacity="0.55" />
    </svg>
  );
}
