import { useEffect, useState, type Ref } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, AlertTriangle, HelpCircle, Loader2, ShieldCheck, Gauge, Timer } from 'lucide-react';
import { useCountUp } from '@/hooks/useCountUp';

type Status = 'valid' | 'invalid' | 'risky' | 'unknown';

const statusMeta: Record<Status, { label: string; icon: typeof CheckCircle2; cls: string; dot: string }> = {
  valid: { label: 'Valid', icon: CheckCircle2, cls: 'text-success-600 dark:text-success-400 bg-success-50 dark:bg-success-900/30 border-success-200 dark:border-success-800', dot: 'bg-success-500' },
  invalid: { label: 'Invalid', icon: XCircle, cls: 'text-danger-600 dark:text-danger-400 bg-danger-50 dark:bg-danger-900/30 border-danger-200 dark:border-danger-800', dot: 'bg-danger-500' },
  risky: { label: 'Risky', icon: AlertTriangle, cls: 'text-warning-600 dark:text-warning-400 bg-warning-50 dark:bg-warning-900/30 border-warning-200 dark:border-warning-800', dot: 'bg-warning-500' },
  unknown: { label: 'Unknown', icon: HelpCircle, cls: 'text-ink-600 dark:text-ink-300 bg-ink-100 dark:bg-ink-800/60 border-ink-200 dark:border-ink-700', dot: 'bg-ink-400' },
};

const sampleEmails: { email: string; status: Status }[] = [
  { email: 'priya.sharma@example.com', status: 'valid' },
  { email: 'not-a-real@mail.test', status: 'invalid' },
  { email: 'info@company-demo.com', status: 'risky' },
  { email: 'someone@catchall-demo.org', status: 'unknown' },
  { email: 'arun.patel@example.com', status: 'valid' },
  { email: 'hello@team-demo.io', status: 'valid' },
];

function StatChip({
  icon: Icon,
  label,
  value,
  valueRef,
}: {
  icon: typeof Gauge;
  label: string;
  value: string;
  valueRef?: Ref<HTMLSpanElement>;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-ink-200/80 dark:border-ink-700/80 bg-white/70 dark:bg-ink-900/70 px-3 py-2">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-brand text-white">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div>
        <span ref={valueRef} className="block text-sm font-bold text-ink-900 dark:text-white leading-none tabular-nums">{value}</span>
        <div className="text-[10px] uppercase tracking-wide text-ink-500 dark:text-ink-400 mt-0.5">{label}</div>
      </div>
    </div>
  );
}

export function HeroDashboard() {
  const [verifying, setVerifying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ email: string; status: Status } | null>(null);
  const [input, setInput] = useState('priya.sharma@example.com');
  const [feedIdx, setFeedIdx] = useState(0);

  // Live activity feed
  useEffect(() => {
    const t = window.setInterval(() => setFeedIdx((i) => i + 1), 2200);
    return () => window.clearInterval(t);
  }, []);

  const runVerify = () => {
    if (verifying) return;
    setVerifying(true);
    setProgress(0);
    setResult(null);
    const started = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - started) / 1800);
      setProgress(Math.round(p * 100));
      if (p < 1) requestAnimationFrame(tick);
      else {
        const match = sampleEmails.find((s) => s.email === input.trim()) ?? sampleEmails[0];
        setResult({ email: input.trim() || match.email, status: match.status });
        setVerifying(false);
      }
    };
    requestAnimationFrame(tick);
  };

  const accuracy = useCountUp(99, 1800);
  const processed = useCountUp(48210, 2200);

  const feed = Array.from({ length: 4 }, (_, i) => sampleEmails[(feedIdx + i) % sampleEmails.length]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, rotateX: 8 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.9, delay: 0.3, ease: [0.21, 0.6, 0.35, 1] }}
      className="relative"
    >
      {/* glow behind card */}
      <div aria-hidden className="absolute -inset-6 rounded-[2rem] bg-gradient-brand-soft blur-2xl" />

      <div className="relative rounded-2xl border border-ink-200/80 dark:border-ink-700/80 bg-white/90 dark:bg-ink-900/90 backdrop-blur-xl shadow-lift overflow-hidden">
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b border-ink-200/70 dark:border-ink-700/70 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-danger-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-warning-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-success-400" />
          <span className="ml-3 text-xs font-medium text-ink-500 dark:text-ink-400">app.saralmailer.com/verify</span>
        </div>

        <div className="p-5 sm:p-6">
          {/* input row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runVerify()}
                placeholder="name@company.com"
                aria-label="Email address to verify"
                className="w-full rounded-xl border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-950 px-4 py-3 text-sm text-ink-900 dark:text-white placeholder:text-ink-500 dark:placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition"
              />
            </div>
            <button
              onClick={runVerify}
              disabled={verifying}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-6 py-3 text-sm font-semibold text-white shadow-glow hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
            >
              {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              {verifying ? 'Verifying…' : 'Verify Email'}
            </button>
          </div>

          {/* progress */}
          <AnimatePresence>
            {verifying && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-4 rounded-xl border border-brand-200 dark:border-brand-900 bg-brand-50 dark:bg-brand-950/50 px-4 py-3">
                  <div className="flex items-center justify-between text-xs font-medium text-brand-700 dark:text-brand-300 mb-2">
                    <span>Running layered checks: syntax → domain → MX → SMTP</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-brand-200/60 dark:bg-brand-900 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* result */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mt-4 flex items-center justify-between rounded-xl border px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-xs text-ink-500 dark:text-ink-400">Sample result</div>
                  <div className="truncate text-sm font-semibold text-ink-900 dark:text-white">{result.email}</div>
                </div>
                <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusMeta[result.status].cls}`}>
                  {(() => { const I = statusMeta[result.status].icon; return <I className="h-3.5 w-3.5" />; })()}
                  {statusMeta[result.status].label}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* status legend */}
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

          {/* stats + activity feed */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="grid grid-cols-2 gap-2 content-start">
              <StatChip icon={Gauge} label="Accuracy" value={`${accuracy.value}%`} valueRef={accuracy.ref} />
              <StatChip icon={Timer} label="Avg. check" value="1.8s" />
              <div className="col-span-2">
                <StatChip icon={ShieldCheck} label="Processed today" value={processed.value.toLocaleString('en-IN')} valueRef={processed.ref} />
              </div>
              <p className="col-span-2 text-[11px] leading-snug text-ink-500 dark:text-ink-400">
                Demonstration data for illustration — not connected to a live verification engine.
              </p>
            </div>

            <div className="rounded-xl border border-ink-200/80 dark:border-ink-700/80 bg-ink-50/60 dark:bg-ink-950/50 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-500 dark:text-ink-400">Live activity</span>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-success-500" />
                </span>
              </div>
              <ul className="space-y-1.5">
                {feed.map((f, i) => {
                  const M = statusMeta[f.status];
                  const I = M.icon;
                  return (
                    <motion.li
                      key={`${f.email}-${feedIdx}-${i}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: i === 0 ? 1 : 1 - i * 0.22, x: 0 }}
                      transition={{ duration: 0.3 }}
                      className="flex items-center gap-2 text-xs"
                    >
                      <I className={`h-3.5 w-3.5 shrink-0 ${M.cls.split(' ')[0]}`} />
                      <span className="truncate text-ink-600 dark:text-ink-300">{f.email}</span>
                      <span className={`ml-auto shrink-0 font-semibold ${M.cls.split(' ')[0]}`}>{M.label}</span>
                    </motion.li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* floating badges */}
      <motion.div
        className="absolute left-4 sm:left-8 -bottom-12 hidden sm:block"
        animate={{ y: [0, -12, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="glass-card rounded-2xl px-4 py-3 shadow-lift">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 dark:text-ink-400">Bounce rate</div>
          <div className="text-lg font-bold text-success-600 dark:text-success-400">−86%</div>
        </div>
      </motion.div>
      <motion.div
        className="absolute -right-3 sm:-right-5 -top-5 hidden sm:block"
        animate={{ y: [0, 12, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      >
        <div className="glass-card rounded-2xl px-4 py-3 shadow-lift">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 dark:text-ink-400">List cleaned</div>
          <div className="text-lg font-bold text-gradient">50,000 rows</div>
        </div>
      </motion.div>
    </motion.div>
  );
}
