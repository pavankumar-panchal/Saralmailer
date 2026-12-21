import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, CheckCircle2, Copy, KeyRound, LogIn, Mail, X } from 'lucide-react';
import { pricingPlans } from '@/data/pricing';
import { parseAccessHash, type PlanId } from '@/lib/access';
import { externalProps, mailtoHref, site } from '@/config/site';
import { KeyArt } from '../svg/Art';

const VOLUMES = ['Under 1,000 / month', '1,000 – 10,000 / month', '10,000 – 50,000 / month', '50,000 – 5 lakh / month', 'More than 5 lakh / month'];
const USES = ['Clean a list before a campaign', 'Check sign-ups in my app or website', 'Keep CRM contacts clean', 'Lead generation / sales outreach', 'Something else'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

type Form = { name: string; email: string; company: string; volume: string; use: string; notes: string };
const EMPTY: Form = { name: '', email: '', company: '', volume: VOLUMES[0], use: USES[0], notes: '' };

/** "Get API access" request — opens on #get-access[/plan]. Sends a pre-filled email to the team,
 *  which creates the account and API key with the chosen plan's limits. */
export function AccessDialog() {
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<PlanId>('free');
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [sent, setSent] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const firstField = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  // open from any link to #get-access, then clear the hash so the same link works again
  useEffect(() => {
    const check = () => {
      const hit = parseAccessHash(window.location.hash);
      if (!hit) return;
      returnFocus.current = document.activeElement as HTMLElement | null;
      setPlan(hit.plan);
      setSent(null);
      setOpen(true);
      history.replaceState(null, '', window.location.pathname + window.location.search);
    };
    check();
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, []);

  // lock scroll, focus the first field, close on Escape, keep Tab inside the dialog
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => firstField.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      returnFocus.current?.focus?.();
    };
  }, [open]);

  const P = pricingPlans.find((p) => p.id === plan) ?? pricingPlans[0];
  const set = (k: keyof Form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const summary = () =>
    [
      `Plan: ${P.name} (${P.limits.checks})`,
      `Name: ${form.name.trim()}`,
      `Work email: ${form.email.trim()}`,
      form.company.trim() && `Company: ${form.company.trim()}`,
      `Expected volume: ${form.volume}`,
      `Use: ${form.use}`,
      form.notes.trim() && `Notes: ${form.notes.trim()}`,
    ]
      .filter(Boolean)
      .join('\n');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = 'Please enter your name.';
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Please enter a valid work email.';
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = `Hello SaralMailer team,\n\nPlease set up API access for me.\n\n${summary()}\n\nThank you.`;
    window.location.href = mailtoHref(`API access request — ${P.name} plan`, body);
    setSent(summary());
  };

  const copy = () => {
    navigator.clipboard?.writeText(`To: ${site.contactEmail}\n\n${sent ?? ''}`).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const field =
    'w-full rounded-xl border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-950 px-3.5 py-2.5 text-sm text-ink-900 dark:text-white placeholder:text-ink-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-brand-500';
  const label = 'mb-1.5 block text-xs font-semibold text-ink-700 dark:text-ink-300';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="access-title"
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="relative grid max-h-[94vh] w-full max-w-4xl overflow-hidden rounded-t-3xl border border-ink-200 dark:border-ink-800 bg-white dark:bg-ink-900 shadow-2xl sm:rounded-3xl md:grid-cols-[0.9fr_1.1fr]"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 dark:hover:bg-ink-800 dark:hover:text-white"
            >
              <X className="h-[18px] w-[18px]" />
            </button>

            {/* left: what you get */}
            <div className="relative hidden flex-col overflow-hidden bg-gradient-to-br from-brand-50 via-white to-accent-50 p-7 dark:from-brand-950/70 dark:via-ink-900 dark:to-accent-950/60 md:flex">
              <div aria-hidden className="absolute inset-0 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
              <KeyArt className="relative mx-auto w-full max-w-[300px]" />
              <div className="relative mt-4">
                <div className="text-xs font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">{P.name} plan</div>
                <div className="mt-1 text-sm text-ink-600 dark:text-ink-300">{P.tagline}</div>
                <dl className="mt-4 grid grid-cols-2 gap-2">
                  {(
                    [
                      ['Checks', P.limits.checks],
                      ['Requests', P.limits.rpm],
                      ['API keys', P.limits.keys],
                      ['Bulk job', P.limits.bulk],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-white/70 bg-white/70 px-3 py-2 dark:border-ink-700/70 dark:bg-ink-900/60">
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">{k}</dt>
                      <dd className="text-sm font-bold text-ink-900 dark:text-white">{v}</dd>
                    </div>
                  ))}
                </dl>
                <ol className="mt-5 space-y-2.5 text-sm text-ink-600 dark:text-ink-300">
                  {['Send this short request', 'We set up your account and API key', 'Log in, copy your key and start checking'].map((t, i) => (
                    <li key={t} className="flex items-center gap-2.5">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-brand text-[11px] font-bold text-white">{i + 1}</span>
                      {t}
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* right: form / done */}
            <div className="overflow-y-auto p-6 sm:p-8">
              {sent ? (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex h-full flex-col justify-center py-6 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-success-500" />
                  <h2 id="access-title" className="mt-4 text-2xl font-bold tracking-tight text-ink-900 dark:text-white">
                    Almost done — send the email
                  </h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500 dark:text-ink-400">
                    Your email app opened with the request filled in. Press send and we'll set up your {P.name} account and API key.
                  </p>
                  <div className="mx-auto mt-6 w-full max-w-sm rounded-2xl border border-ink-200 bg-ink-50 p-4 text-left dark:border-ink-700 dark:bg-ink-950/60">
                    <div className="text-xs text-ink-500 dark:text-ink-400">
                      Nothing opened? Send these details to{' '}
                      <a className="font-semibold text-brand-600 dark:text-brand-400" href={`mailto:${site.contactEmail}`}>
                        {site.contactEmail}
                      </a>
                    </div>
                    <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-ink-700 dark:text-ink-300">{sent}</pre>
                    <button
                      type="button"
                      onClick={copy}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-700 transition hover:border-brand-300 dark:border-ink-700 dark:text-ink-200"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-success-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy details'}
                    </button>
                  </div>
                  <button type="button" onClick={() => setOpen(false)} className="mt-6 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
                    Back to the site
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={submit} noValidate>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
                    <KeyRound className="h-4 w-4" /> API access
                  </div>
                  <h2 id="access-title" className="mt-2 pr-8 text-2xl font-bold tracking-tight text-ink-900 dark:text-white">
                    Get your SaralMailer API key
                  </h2>
                  <p className="mt-1.5 text-sm text-ink-500 dark:text-ink-400">
                    Pick a plan and tell us a little about your use. Free accounts get {site.freeAccountDaily} checks a day.
                  </p>

                  <fieldset className="mt-5">
                    <legend className={label}>Plan</legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {pricingPlans.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPlan(p.id)}
                          aria-pressed={plan === p.id}
                          className={`rounded-xl border px-3 py-2 text-left transition ${
                            plan === p.id
                              ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500 dark:bg-brand-950/50'
                              : 'border-ink-200 hover:border-brand-300 dark:border-ink-700 dark:hover:border-ink-500'
                          }`}
                        >
                          <span className="block truncate text-[13px] font-bold text-ink-900 dark:text-white sm:text-sm">{p.name}</span>
                          <span className="block text-[11px] text-ink-500 dark:text-ink-400">{p.limits.checks}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="acc-name" className={label}>Full name</label>
                      <input ref={firstField} id="acc-name" className={field} value={form.name} onChange={set('name')} autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'acc-name-err' : undefined} />
                      {errors.name && <p id="acc-name-err" className="mt-1 text-xs text-danger-600 dark:text-danger-400">{errors.name}</p>}
                    </div>
                    <div>
                      <label htmlFor="acc-email" className={label}>Work email</label>
                      <input id="acc-email" type="email" inputMode="email" className={field} value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@company.com" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'acc-email-err' : undefined} />
                      {errors.email && <p id="acc-email-err" className="mt-1 text-xs text-danger-600 dark:text-danger-400">{errors.email}</p>}
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="acc-company" className={label}>
                        Company <span className="font-normal text-ink-400">(optional)</span>
                      </label>
                      <input id="acc-company" className={field} value={form.company} onChange={set('company')} autoComplete="organization" />
                    </div>
                    <div>
                      <label htmlFor="acc-volume" className={label}>Expected volume</label>
                      <select id="acc-volume" className={field} value={form.volume} onChange={set('volume')}>
                        {VOLUMES.map((v) => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="acc-use" className={label}>Main use</label>
                      <select id="acc-use" className={field} value={form.use} onChange={set('use')}>
                        {USES.map((v) => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="acc-notes" className={label}>
                        Anything else? <span className="font-normal text-ink-400">(optional)</span>
                      </label>
                      <textarea id="acc-notes" rows={2} className={`${field} resize-none`} value={form.notes} onChange={set('notes')} />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="group mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-5 py-3 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.99]"
                  >
                    <Mail className="h-4 w-4" /> Request {P.name} access
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500 dark:text-ink-400">
                    <span>Opens your email app — nothing is sent until you press send.</span>
                    {site.loginUrl && (
                      <a href={site.loginUrl} {...externalProps(site.loginUrl)} className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline dark:text-brand-400">
                        <LogIn className="h-3.5 w-3.5" /> Already have an account?
                      </a>
                    )}
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
