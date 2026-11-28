/** Static visual for devices without WebGL (and the server render). */
export function CarFallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-end overflow-hidden red-glow">
      <svg viewBox="0 0 1200 420" className="mr-[-4%] w-[min(1100px,92%)] md:w-[62%]" role="img" aria-label="APEX-01 car silhouette">
        <defs>
          <linearGradient id="fb-body" x1="0" x2="1">
            <stop offset="0" stopColor="#5a0300" />
            <stop offset="0.55" stopColor="#E10600" />
            <stop offset="1" stopColor="#7a0400" />
          </linearGradient>
          <radialGradient id="fb-floor" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#E10600" stopOpacity="0.35" />
            <stop offset="1" stopColor="#E10600" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="600" cy="352" rx="560" ry="34" fill="url(#fb-floor)" />
        {/* rear wing */}
        <path d="M70 120 h120 l6 16 h-120z M90 136 h30 v150 h-30z" fill="#141518" />
        {/* body */}
        <path
          d="M110 300 L120 230 L300 205 L430 150 L520 140 L560 178 L700 196 L860 222 L1050 262 L1135 286 L1140 304 L860 306 L300 312 Z"
          fill="url(#fb-body)"
        />
        <path d="M430 150 L520 140 L540 160 L450 172Z" fill="#0b0b0d" />
        <path d="M520 150 q50 -30 110 6" stroke="#2b2d31" strokeWidth="8" fill="none" />
        <circle cx="560" cy="172" r="22" fill="#F2EFE8" />
        {/* front wing */}
        <path d="M1010 300 h170 l-6 14 h-170z" fill="#141518" />
        {/* wheels */}
        {[230, 930].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="290" r="78" fill="#0d0d0f" />
            <circle cx={cx} cy="290" r="50" fill="#1b1c1f" />
            <circle cx={cx} cy="290" r="62" stroke="#E10600" strokeWidth="2" fill="none" />
          </g>
        ))}
      </svg>
    </div>
  );
}
