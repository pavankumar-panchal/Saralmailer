import {
  BarChart3,
  Braces,
  CopyX,
  FileSpreadsheet,
  Globe,
  Inbox,
  Server,
  ShieldCheck,
  SpellCheck,
  Trash2,
  UserX,
  Zap,
  type LucideIcon,
} from 'lucide-react';

type Check = { icon: LucideIcon; label: string };

const rowA: Check[] = [
  { icon: Braces, label: 'Syntax validation' },
  { icon: Globe, label: 'Domain checks' },
  { icon: Server, label: 'MX records' },
  { icon: ShieldCheck, label: 'SMTP handshake' },
  { icon: Trash2, label: 'Disposable detection' },
  { icon: UserX, label: 'Role-based detection' },
];
const rowB: Check[] = [
  { icon: SpellCheck, label: 'Typo correction' },
  { icon: Inbox, label: 'Catch-all domains' },
  { icon: CopyX, label: 'Duplicate removal' },
  { icon: FileSpreadsheet, label: 'Bulk CSV' },
  { icon: Zap, label: 'Real-time API' },
  { icon: BarChart3, label: 'Verification analytics' },
];

function Chip({ icon: Icon, label }: Check) {
  return (
    <li className="group/chip flex shrink-0 items-center gap-3 rounded-full border border-ink-200/80 dark:border-ink-800 bg-white/80 dark:bg-ink-900/70 py-2 pl-2 pr-4 shadow-soft backdrop-blur transition-colors duration-300 hover:border-brand-300 dark:hover:border-accent-500/60">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-brand text-white shadow-glow transition-transform duration-300 group-hover/chip:rotate-12">
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-sm font-semibold text-ink-800 dark:text-ink-100">{label}</span>
      <span className="relative flex h-2 w-2" aria-hidden>
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-400 opacity-50" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-success-500" />
      </span>
    </li>
  );
}

/** One infinitely looping row (two copies, CSS translate -50%). Pauses while hovered. */
function LoopRow({ items, reverse, duration }: { items: Check[]; reverse?: boolean; duration: string }) {
  return (
    <div className="group overflow-hidden">
      {/* one track holding both copies; the marquee keyframe shifts it by exactly one copy (-50%) */}
      <div
        style={{ animationDuration: duration, animationDirection: reverse ? 'reverse' : 'normal' }}
        className="flex w-max animate-marquee group-hover:[animation-play-state:paused]"
      >
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 gap-4 py-1 pr-4">
            {items.map((c) => (
              <Chip key={c.label} {...c} />
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

/** Logo-loop style band of the checks every address runs through. */
export function ChecksMarquee() {
  return (
    <section aria-labelledby="checks-heading" className="relative py-12 sm:py-16">
      <div className="section-shell">
        <h2
          id="checks-heading"
          className="flex items-center justify-center gap-3 sm:gap-4 whitespace-nowrap text-center text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] sm:tracking-[0.2em] text-ink-500 dark:text-ink-400"
        >
          <span aria-hidden className="h-px w-6 sm:w-16 bg-gradient-to-r from-transparent to-ink-300 dark:to-ink-700" />
          <span>
            <span className="text-gradient-flow">12 checks</span> on every address
          </span>
          <span aria-hidden className="h-px w-6 sm:w-16 bg-gradient-to-l from-transparent to-ink-300 dark:to-ink-700" />
        </h2>
      </div>

      <div className="mt-8 space-y-4 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <LoopRow items={rowA} duration="38s" />
        <LoopRow items={rowB} duration="44s" reverse />
      </div>
    </section>
  );
}
