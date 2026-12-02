import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Loader2,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  Braces,
  Globe,
  Server,
  Trash2,
  UserX,
} from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';

type FinalStatus = 'valid' | 'invalid' | 'risky' | 'unknown';

type CheckRow = {
  label: string;
  icon: typeof Braces;
  value: string;
  pass: boolean | null; // null = neutral / n/a
};

const finalMeta: Record<FinalStatus, { label: string; icon: typeof CheckCircle2; cls: string }> = {
  valid: { label: 'Valid', icon: CheckCircle2, cls: 'bg-success-50 dark:bg-success-900/30 text-success-700 dark:text-success-300 border-success-200 dark:border-success-800' },
  invalid: { label: 'Invalid', icon: XCircle, cls: 'bg-danger-50 dark:bg-danger-900/30 text-danger-700 dark:text-danger-300 border-danger-200 dark:border-danger-800' },
  risky: { label: 'Risky', icon: AlertTriangle, cls: 'bg-warning-50 dark:bg-warning-900/30 text-warning-700 dark:text-warning-300 border-warning-200 dark:border-warning-800' },
  unknown: { label: 'Unknown', icon: HelpCircle, cls: 'bg-ink-100 dark:bg-ink-800/60 text-ink-700 dark:text-ink-300 border-ink-200 dark:border-ink-700' },
};

/** Demonstration data — not a live verification engine. */
const demoResults: Record<string, { final: FinalStatus; rows: Omit<CheckRow, 'icon'>[] }> = {
  valid: {
    final: 'valid',
    rows: [
      { label: 'Syntax validation', value: 'Passed', pass: true },
      { label: 'Domain validation', value: 'example.com — active domain', pass: true },
      { label: 'MX record status', value: 'Mail servers found', pass: true },
      { label: 'SMTP verification', value: 'Mailbox exists', pass: true },
      { label: 'Disposable email detection', value: 'Not disposable', pass: true },
      { label: 'Role-based email detection', value: 'Personal address', pass: true },
    ],
  },
  invalid: {
    final: 'invalid',
    rows: [
      { label: 'Syntax validation', value: 'Passed', pass: true },
      { label: 'Domain validation', value: 'Domain has no mail service', pass: false },
      { label: 'MX record status', value: 'No MX records found', pass: false },
      { label: 'SMTP verification', value: 'Could not verify', pass: false },
      { label: 'Disposable email detection', value: 'Not disposable', pass: true },
      { label: 'Role-based email detection', value: 'Personal address', pass: true },
    ],
  },
  risky: {
    final: 'risky',
    rows: [
      { label: 'Syntax validation', value: 'Passed', pass: true },
      { label: 'Domain validation', value: 'Active domain', pass: true },
      { label: 'MX record status', value: 'Mail servers found', pass: true },
      { label: 'SMTP verification', value: 'Server accepts all mail', pass: null },
      { label: 'Disposable email detection', value: 'Not disposable', pass: true },
      { label: 'Role-based email detection', value: 'Role-based (info@)', pass: false },
    ],
  },
  unknown: {
    final: 'unknown',
    rows: [
      { label: 'Syntax validation', value: 'Passed', pass: true },
      { label: 'Domain validation', value: 'Active domain', pass: true },
      { label: 'MX record status', value: 'Mail servers found', pass: true },
      { label: 'SMTP verification', value: 'No definitive response (catch-all)', pass: null },
      { label: 'Disposable email detection', value: 'Not disposable', pass: true },
      { label: 'Role-based email detection', value: 'Personal address', pass: true },
    ],
  },
};

const rowIcons = [Braces, Globe, Server, ShieldCheck, Trash2, UserX];

export function VerificationDemo() {
  const [email, setEmail] = useState('priya.sharma@example.com');
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [current, setCurrent] = useState<'valid' | 'invalid' | 'risky' | 'unknown'>('valid');

  const pickKind = (kind: 'valid' | 'invalid' | 'risky' | 'unknown') => {
    const samples: Record<string, string> = {
      valid: 'priya.sharma@example.com',
      invalid: 'not-a-real@mail.test',
      risky: 'info@company-demo.com',
      unknown: 'someone@catchall-demo.org',
    };
    setEmail(samples[kind]);
    setCurrent(kind);
    run(samples[kind], kind);
  };

  const run = (addr: string, kind: 'valid' | 'invalid' | 'risky' | 'unknown') => {
    setState('loading');
    window.setTimeout(() => {
      setCurrent(kind);
      setState('done');
    }, 1200);
  };

  const verify = () => {
    // Demonstration only: chooses a sample scenario based on the input.
    let kind: FinalStatus = 'valid';
    if (/@(mail\.test|test\.com|tempmail\..*)$/i.test(email.trim())) kind = 'invalid';
    else if (/^(info|support|admin|sales|hello|contact)@/i.test(email.trim())) kind = 'risky';
    else if (/catchall/i.test(email.trim())) kind = 'unknown';
    setCurrent(kind);
    setState('loading');
    window.setTimeout(() => setState('done'), 1400);
  };

  const result = demoResults[current];
  const F = finalMeta[result.final];

  return (
    <section id="demo" className="py-20 lg:py-28">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="Interactive demo"
            title={<>Experience Intelligent Email Verification</>}
            description="Enter an address and run a sample verification. Each check below uses clearly labeled demonstration data — it is not connected to a live verification engine."
          />
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <div className="mx-auto max-w-3xl rounded-3xl border border-ink-200/80 dark:border-ink-700/80 bg-white dark:bg-ink-900 shadow-lift overflow-hidden">
            {/* input bar */}
            <div className="flex flex-col sm:flex-row gap-3 p-5 sm:p-6 border-b border-ink-200/70 dark:border-ink-700/70 bg-ink-50/60 dark:bg-ink-950/40">
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && verify()}
                placeholder="name@company.com"
                aria-label="Email address to verify"
                className="flex-1 rounded-xl border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-950 px-4 py-3 text-sm text-ink-900 dark:text-white placeholder:text-ink-500 dark:placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition"
              />
              <button
                onClick={verify}
                disabled={state === 'loading'}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-6 py-3 text-sm font-semibold text-white shadow-glow hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
              >
                {state === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                {state === 'loading' ? 'Verifying…' : 'Verify'}
              </button>
            </div>

            {/* sample scenario chips */}
            <div className="flex flex-wrap items-center gap-2 px-5 sm:px-6 pt-4">
              <span className="text-xs text-ink-500 dark:text-ink-400 mr-1">Try a sample:</span>
              {(['valid', 'invalid', 'risky', 'unknown'] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => pickKind(k)}
                  className="rounded-full border border-ink-200 dark:border-ink-700 px-3 py-1 text-xs font-semibold capitalize text-ink-600 dark:text-ink-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition"
                >
                  {k} result
                </button>
              ))}
            </div>

            <div className="p-5 sm:p-6">
              <AnimatePresence mode="wait">
                {state === 'loading' ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-2.5"
                  >
                    {result.rows.map((r, i) => (
                      <div key={r.label} className="h-12 rounded-xl bg-ink-100 dark:bg-ink-800/70 animate-pulse" style={{ animationDelay: `${i * 90}ms` }} />
                    ))}
                  </motion.div>
                ) : (
                  <motion.div key={`result-${current}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between mb-5">
                      <div>
                        <div className="text-xs uppercase tracking-wide text-ink-500 dark:text-ink-400">Email address</div>
                        <div className="text-sm font-semibold text-ink-900 dark:text-white">{email || '—'}</div>
                      </div>
                      <div>
                        <div className="text-xs uppercase tracking-wide text-ink-500 dark:text-ink-400 mb-1">Final verification status</div>
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold ${F.cls}`}>
                          <F.icon className="h-4 w-4" />
                          {F.label}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-2">
                      {result.rows.map((r, i) => {
                        const Icon = rowIcons[i];
                        return (
                          <motion.li
                            key={r.label}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.07 }}
                            className="flex items-center gap-3 rounded-xl border border-ink-200/70 dark:border-ink-700/70 px-4 py-3"
                          >
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="text-sm font-medium text-ink-700 dark:text-ink-200">{r.label}</span>
                            <span className="ml-auto flex items-center gap-2 text-xs font-semibold text-right">
                              {r.value}
                              {r.pass === true && <CheckCircle2 className="h-4 w-4 text-success-500" />}
                              {r.pass === false && <XCircle className="h-4 w-4 text-danger-500" />}
                              {r.pass === null && <AlertTriangle className="h-4 w-4 text-warning-500" />}
                            </span>
                          </motion.li>
                        );
                      })}
                    </ul>

                    <p className="mt-4 text-[11px] text-ink-500 dark:text-ink-400">
                      Demonstration data — these checks are illustrative samples, not live verification results.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
