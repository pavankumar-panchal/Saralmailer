import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Layers, ShieldCheck, SpellCheck, Timer, Trash2, Zap, type LucideIcon } from 'lucide-react';
import { requestVerify } from '@/lib/verify';
import { LIVE_VALIDATION, useFreeQuota } from '@/lib/validateApi';

type Status = 'valid' | 'invalid' | 'risky' | 'unknown';

const statusMeta: Record<Status, { label: string; cls: string; dot: string }> = {
  valid: { label: 'Valid', cls: 'text-success-600 dark:text-success-400 bg-success-50 dark:bg-success-900/30 border-success-200 dark:border-success-800', dot: 'bg-success-500' },
  invalid: { label: 'Invalid', cls: 'text-danger-600 dark:text-danger-400 bg-danger-50 dark:bg-danger-900/30 border-danger-200 dark:border-danger-800', dot: 'bg-danger-500' },
  risky: { label: 'Risky', cls: 'text-warning-600 dark:text-warning-400 bg-warning-50 dark:bg-warning-900/30 border-warning-200 dark:border-warning-800', dot: 'bg-warning-500' },
  unknown: { label: 'Unknown', cls: 'text-ink-600 dark:text-ink-300 bg-ink-100 dark:bg-ink-800/60 border-ink-200 dark:border-ink-700', dot: 'bg-ink-400' },
};

function StatChip({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-ink-200/80 dark:border-ink-700/80 bg-white/70 dark:bg-ink-900/70 px-3 py-2.5">
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-brand text-white">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <span className="block text-sm font-bold leading-none text-ink-900 dark:text-white tabular-nums">
          {value}
        </span>
        <div className="mt-1 truncate text-[10px] uppercase tracking-wide text-ink-500 dark:text-ink-400">{label}</div>
      </div>
    </div>
  );
}

/** Hero product mock. "Verify" hands the address to the live pipeline demo below. */
export function HeroDashboard() {
  const [input, setInput] = useState('priya.sharma@example.com');
  const quota = useFreeQuota();

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (input.trim()) requestVerify(input.trim());
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, rotateX: 8 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.9, delay: 0.3, ease: [0.21, 0.6, 0.35, 1] }}
      className="relative"
    >
      {/* glow behind card */}
      <div aria-hidden className="absolute -inset-6 rounded-[2rem] bg-gradient-brand-soft blur-2xl" />

      <div className="relative overflow-hidden rounded-2xl border border-ink-200/80 dark:border-ink-700/80 bg-white/90 dark:bg-ink-900/90 shadow-lift backdrop-blur-xl">
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b border-ink-200/70 dark:border-ink-700/70 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-danger-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-warning-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-success-400" />
          <span className="ml-3 text-xs font-medium text-ink-500 dark:text-ink-400">SaralMailer · live check</span>

        </div>

        <div className="p-5 sm:p-6">
          <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row" noValidate>
            <label htmlFor="hero-email" className="sr-only">
              Email address to verify
            </label>
            <input
              id="hero-email"
              type="email"
              inputMode="email"
              autoComplete="off"
              spellCheck={false}
              maxLength={254}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="name@company.com"
              className="w-full flex-1 rounded-xl border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-950 px-4 py-3 text-sm text-ink-900 dark:text-white placeholder:text-ink-500 dark:placeholder:text-ink-400 transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-6 py-3 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              Verify Email
            </button>
          </form>

          {/* the outcomes every address resolves to */}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(statusMeta) as Status[]).map((s) => {
              const M = statusMeta[s];
              return (
                <div key={s} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${M.cls}`}>
                  <span className={`h-2 w-2 rounded-full ${M.dot} animate-pulse-soft`} />
                  {M.label}
                </div>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <StatChip icon={Layers} label="Per address" value="6 checks" />
            <StatChip icon={Timer} label="Typical answer" value="1–5 s" />
            <StatChip icon={Zap} label="Free today" value={LIVE_VALIDATION ? `${quota.remaining} of ${quota.limit}` : 'Demo'} />
          </div>
          <p className="mt-3 text-[11px] leading-snug text-ink-500 dark:text-ink-400">
            {LIVE_VALIDATION
              ? 'Press Verify to check the address live — the full result opens in the pipeline below.'
              : 'Press Verify to watch the address run through the checks below.'}
          </p>
        </div>
      </div>

      {/* floating badges */}
      <motion.div
        className="absolute -bottom-12 left-4 hidden sm:left-8 sm:block"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="glass-card flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lift">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400">
            <SpellCheck className="h-4 w-4" />
          </span>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-ink-500 dark:text-ink-400">Typo caught</div>
            <div className="font-mono text-xs font-semibold text-ink-900 dark:text-white">
              gmial.com <span className="text-ink-400">→</span> <span className="text-success-600 dark:text-success-400">gmail.com</span>
            </div>
          </div>
        </div>
      </motion.div>
      <motion.div
        className="absolute -right-3 -top-5 hidden sm:-right-5 sm:block"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <div className="glass-card flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lift">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-600 dark:text-fuchsia-400">
            <Trash2 className="h-4 w-4" />
          </span>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-ink-500 dark:text-ink-400">Disposable blocked</div>
            <div className="font-mono text-xs font-semibold text-ink-900 dark:text-white">mailinator.com</div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
