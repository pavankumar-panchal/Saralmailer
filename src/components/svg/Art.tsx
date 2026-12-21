import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/* Hand-built SVG artwork for the access, quota and result-guide UI.
   Gradient ids come from useId() so several copies can share a page. */

/* ───────────────────────── free-check ring ───────────────────────── */

/** Ring split into one arc per free check; remaining checks glow, used ones fade. */
export function QuotaRing({ limit, remaining, size = 44 }: { limit: number; remaining: number; size?: number }) {
  const id = useId().replace(/:/g, '');
  const n = Math.max(1, limit);
  const r = 16;
  const c = 2 * Math.PI * r;
  const gap = n > 1 ? 3.2 : 0;
  const seg = c / n - gap;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={`${remaining} of ${limit} free checks left`}>
      <defs>
        <linearGradient id={`qr-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3186fc" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <g transform="rotate(-90 20 20)">
        {Array.from({ length: n }, (_, i) => {
          const left = i < remaining;
          return (
            <motion.circle
              key={i}
              cx="20"
              cy="20"
              r={r}
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              stroke={left ? `url(#qr-${id})` : 'currentColor'}
              className={left ? '' : 'text-ink-200 dark:text-ink-700'}
              strokeDasharray={`${seg} ${c - seg}`}
              strokeDashoffset={-(i * (seg + gap))}
              initial={false}
              animate={{ opacity: left ? 1 : 0.9 }}
            />
          );
        })}
      </g>
      <text x="20" y="24.5" textAnchor="middle" className="fill-ink-900 dark:fill-white" style={{ font: '700 12px Inter, system-ui, sans-serif' }}>
        {remaining}
      </text>
    </svg>
  );
}

/* ───────────────────────── API key illustration ───────────────────────── */

/** Key card, envelope and shield with a slow orbit — used in the access dialog. */
export function KeyArt({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 280 200" className={className} role="img" aria-label="An API key unlocking verified email">
      <defs>
        <linearGradient id={`ka-brand-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3186fc" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id={`ka-card-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".95" />
          <stop offset="1" stopColor="#eef2ff" stopOpacity=".9" />
        </linearGradient>
        <radialGradient id={`ka-glow-${id}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#8b5cf6" stopOpacity=".45" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
        <filter id={`ka-shadow-${id}`} x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#1e1b4b" floodOpacity=".18" />
        </filter>
      </defs>

      <circle cx="140" cy="100" r="96" fill={`url(#ka-glow-${id})`} />
      {/* orbit */}
      <ellipse cx="140" cy="104" rx="118" ry="38" fill="none" stroke={`url(#ka-brand-${id})`} strokeOpacity=".35" strokeDasharray="3 7" />
      {!reduce && (
        <circle r="4" fill="#22d3ee">
          <animateMotion dur="7s" repeatCount="indefinite" path="M22 104a118 38 0 1 0 236 0a118 38 0 1 0-236 0" />
        </circle>
      )}

      {/* envelope */}
      <g filter={`url(#ka-shadow-${id})`} transform="translate(46 58) rotate(-8)">
        <rect width="104" height="72" rx="12" fill={`url(#ka-card-${id})`} stroke="#c7d2fe" />
        <path d="M8 12l44 30 44-30" fill="none" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 62l30-22M96 62L66 40" stroke="#a5b4fc" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* key card */}
      <g filter={`url(#ka-shadow-${id})`} transform="translate(118 74) rotate(6)">
        <rect width="124" height="78" rx="14" fill={`url(#ka-brand-${id})`} />
        <rect x="12" y="14" width="30" height="22" rx="5" fill="#fff" fillOpacity=".25" />
        <rect x="12" y="48" width="70" height="6" rx="3" fill="#fff" fillOpacity=".85" />
        <rect x="12" y="60" width="46" height="5" rx="2.5" fill="#fff" fillOpacity=".5" />
        <text x="54" y="30" fill="#fff" style={{ font: '700 11px ui-monospace, SFMono-Regular, Menlo, monospace' }}>
          vk_live_••••
        </text>
        {/* key glyph */}
        <g transform="translate(92 44)" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none">
          <circle cx="8" cy="8" r="6" />
          <path d="M13 12l9 9M18 17l3-3" />
        </g>
      </g>

      {/* verified shield */}
      <g transform="translate(196 28)">
        <path d="M24 2l20 8v14c0 13-9 22-20 26C13 46 4 37 4 24V10z" fill="#10b981" />
        <path d="M15 25l6 6 12-13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {!reduce && (
          <circle cx="24" cy="26" r="22" fill="none" stroke="#10b981" strokeWidth="2">
            <animate attributeName="r" values="22;32" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="opacity" values=".6;0" dur="2.4s" repeatCount="indefinite" />
          </circle>
        )}
      </g>

      {/* sparkles */}
      {[
        [34, 40, 1.2],
        [250, 150, 1],
        [96, 170, 0.8],
      ].map(([x, y, s], i) => (
        <path
          key={i}
          transform={`translate(${x} ${y}) scale(${s})`}
          d="M0-8C1-2 2-1 8 0 2 1 1 2 0 8-1 2-2 1-8 0-2-1-1-2 0-8z"
          fill="#8b5cf6"
          opacity=".7"
        >
          {!reduce && <animate attributeName="opacity" values=".2;.9;.2" dur={`${2.2 + i * 0.7}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </svg>
  );
}

/* ───────────────────────── limit reached illustration ───────────────────────── */

/** Hourglass over a stack of envelopes — "come back tomorrow, or unlock more". */
export function LimitArt({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 160 140" className={className} role="img" aria-label="Daily free checks used">
      <defs>
        <linearGradient id={`la-b-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3186fc" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id={`la-sand-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="128" rx="58" ry="7" className="fill-ink-200/70 dark:fill-ink-800" />
      {/* envelopes */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${18 + i * 6} ${74 - i * 10})`} opacity={1 - i * 0.22}>
          <rect width="78" height="50" rx="9" className="fill-white dark:fill-ink-900" stroke={`url(#la-b-${id})`} strokeWidth="2" />
          <path d="M6 8l33 22 33-22" fill="none" stroke={`url(#la-b-${id})`} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      {/* hourglass */}
      <g transform="translate(96 30)">
        <rect x="0" y="0" width="44" height="7" rx="3.5" fill={`url(#la-b-${id})`} />
        <rect x="0" y="85" width="44" height="7" rx="3.5" fill={`url(#la-b-${id})`} />
        <path d="M6 7h32c0 18-12 24-12 39s12 21 12 39H6c0-18 12-24 12-39S6 25 6 7z" className="fill-white/80 dark:fill-ink-900/80" stroke="#a5b4fc" strokeWidth="2" />
        <path d="M11 14h22c-2 10-8 15-11 20-3-5-9-10-11-20z" fill={`url(#la-sand-${id})`} opacity=".35" />
        <path d="M9 83c2-12 9-17 13-21 4 4 11 9 13 21z" fill={`url(#la-sand-${id})`} />
        {!reduce && (
          <rect x="21" y="44" width="2" height="18" rx="1" fill="#f59e0b">
            <animate attributeName="opacity" values="1;.3;1" dur="1.2s" repeatCount="indefinite" />
          </rect>
        )}
      </g>
    </svg>
  );
}

/* ───────────────────────── status emblems ───────────────────────── */

export type EmblemKind = 'valid' | 'risky' | 'do_not_mail' | 'invalid' | 'unknown';

const EMBLEM: Record<EmblemKind, { from: string; to: string; glyph: JSX.Element }> = {
  valid: {
    from: '#10b981',
    to: '#22d3ee',
    glyph: <path d="M14 25l7 7 14-15" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />,
  },
  risky: {
    from: '#f59e0b',
    to: '#f97316',
    glyph: (
      <g stroke="#fff" strokeWidth="4.5" strokeLinecap="round">
        <path d="M24 14v12" />
        <path d="M24 33.5v.5" />
      </g>
    ),
  },
  do_not_mail: {
    from: '#f43f5e',
    to: '#a855f7',
    glyph: (
      <g fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="12" y="16" width="24" height="17" rx="3" />
        <path d="M13 18l11 8 11-8" />
        <path d="M10 36L38 12" />
      </g>
    ),
  },
  invalid: {
    from: '#ef4444',
    to: '#e11d48',
    glyph: <path d="M16 16l16 16M32 16L16 32" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />,
  },
  unknown: {
    from: '#64748b',
    to: '#3186fc',
    glyph: (
      <g fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 19a5 5 0 1 1 7 4.6c-1.4.6-2 1.6-2 3V28" />
        <path d="M24 34v.5" />
      </g>
    ),
  },
};

/** Rounded-hexagon emblem with a glyph per verification status. */
export function StatusEmblem({ kind, size = 56 }: { kind: EmblemKind; size?: number }) {
  const id = useId().replace(/:/g, '');
  const e = EMBLEM[kind];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs>
        <linearGradient id={`se-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={e.from} />
          <stop offset="1" stopColor={e.to} />
        </linearGradient>
      </defs>
      <path
        d="M20 2.6a8 8 0 0 1 8 0l13.6 7.9a8 8 0 0 1 4 6.9v13.2a8 8 0 0 1-4 6.9L28 45.4a8 8 0 0 1-8 0L6.4 37.5a8 8 0 0 1-4-6.9V17.4a8 8 0 0 1 4-6.9z"
        fill={`url(#se-${id})`}
      />
      <path
        d="M20 2.6a8 8 0 0 1 8 0l13.6 7.9a8 8 0 0 1 4 6.9v13.2a8 8 0 0 1-4 6.9L28 45.4a8 8 0 0 1-8 0L6.4 37.5a8 8 0 0 1-4-6.9V17.4a8 8 0 0 1 4-6.9z"
        fill="none"
        stroke="#fff"
        strokeOpacity=".35"
      />
      <path d="M8 14c6-6 22-9 32 0" stroke="#fff" strokeOpacity=".25" strokeWidth="2" fill="none" />
      {e.glyph}
    </svg>
  );
}

/* ───────────────────────── tier journey connector ───────────────────────── */

/** Dashed wave linking the three access tiers, with a dot travelling along it (desktop). */
export function JourneyLine({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  const d = 'M10 40 C 160 -10, 260 90, 400 40 S 640 -10, 790 40';
  return (
    <svg viewBox="0 0 800 80" preserveAspectRatio="none" className={className} aria-hidden>
      <defs>
        <linearGradient id={`jl-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3186fc" />
          <stop offset=".5" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path d={d} fill="none" stroke={`url(#jl-${id})`} strokeOpacity=".25" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <path d={d} fill="none" stroke={`url(#jl-${id})`} strokeWidth="2" strokeDasharray="6 10" vectorEffect="non-scaling-stroke">
        {!reduce && <animate attributeName="stroke-dashoffset" from="0" to="-160" dur="4s" repeatCount="indefinite" />}
      </path>
      {!reduce && (
        <circle r="5" fill="#8b5cf6">
          <animateMotion dur="6s" repeatCount="indefinite" path={d} />
        </circle>
      )}
    </svg>
  );
}
