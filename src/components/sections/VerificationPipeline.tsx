import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Braces,
  Clock,
  KeyRound,
  LogIn,
  Check,
  CheckCircle2,
  Globe,
  Gauge,
  HelpCircle,
  Loader2,
  Mail,
  RotateCcw,
  Server,
  ShieldCheck,
  SpellCheck,
  Trash2,
  UserX,
  X,
  XCircle,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useInView } from '@/hooks/useFx';
import { VERIFY_EVENT } from '@/lib/verify';
import { LIVE_VALIDATION, humanize, isCached, untilText, useFreeQuota, validateEmail, type ApiResult, type FreeQuota } from '@/lib/validateApi';
import { externalProps, signupHref, site } from '@/config/site';
import { LimitArt, QuotaRing } from '../svg/Art';

/* ───────────────────────── data (illustrative simulation) ───────────────────────── */

type StepResult = 'pass' | 'warn' | 'fail';
type Verdict = 'valid' | 'invalid' | 'risky' | 'unknown';

const STAGES: { icon: LucideIcon; label: string }[] = [
  { icon: Braces, label: 'Syntax' },
  { icon: Globe, label: 'Domain' },
  { icon: Server, label: 'MX records' },
  { icon: ShieldCheck, label: 'SMTP' },
  { icon: Trash2, label: 'Disposable' },
  { icon: UserX, label: 'Role-based' },
];

type Scenario = {
  email: string;
  /** One entry per stage reached; shorter than STAGES when a stage fails. */
  steps: { r: StepResult; detail: string }[];
  verdict: Verdict;
  suggestion?: string;
  /** Live API result (absent for the illustrative samples). */
  live?: boolean;
  pending?: boolean;
  error?: string;
  /** Free daily live checks are used up. */
  limit?: boolean;
  /** Verdict text from the API, e.g. "Do not mail". */
  label?: string;
  /** Why, from the API's sub-status, e.g. "Role based". */
  reason?: string;
  api?: ApiResult;
  ms?: number;
};

const SCENARIOS: Scenario[] = [
  {
    email: 'priya.sharma@example.com',
    verdict: 'valid',
    steps: [
      { r: 'pass', detail: 'RFC 5322 ok' },
      { r: 'pass', detail: 'resolves' },
      { r: 'pass', detail: '2 hosts found' },
      { r: 'pass', detail: '250 mailbox ok' },
      { r: 'pass', detail: 'not disposable' },
      { r: 'pass', detail: 'personal' },
    ],
  },
  {
    email: 'arun.patel@exmaple.com',
    verdict: 'invalid',
    suggestion: 'arun.patel@example.com',
    steps: [
      { r: 'pass', detail: 'RFC 5322 ok' },
      { r: 'fail', detail: 'NXDOMAIN' },
    ],
  },
  {
    email: 'temp.user@mailinator-demo.com',
    verdict: 'risky',
    steps: [
      { r: 'pass', detail: 'RFC 5322 ok' },
      { r: 'pass', detail: 'resolves' },
      { r: 'pass', detail: '1 host found' },
      { r: 'pass', detail: '250 mailbox ok' },
      { r: 'warn', detail: 'throwaway inbox' },
      { r: 'pass', detail: 'personal' },
    ],
  },
  {
    email: 'not-a-real@@mail',
    verdict: 'invalid',
    steps: [{ r: 'fail', detail: 'double “@”' }],
  },
  {
    email: 'info@company-demo.com',
    verdict: 'risky',
    steps: [
      { r: 'pass', detail: 'RFC 5322 ok' },
      { r: 'pass', detail: 'resolves' },
      { r: 'pass', detail: '3 hosts found' },
      { r: 'pass', detail: '250 mailbox ok' },
      { r: 'pass', detail: 'not disposable' },
      { r: 'warn', detail: 'shared inbox' },
    ],
  },
  {
    email: 'someone@catchall-demo.org',
    verdict: 'unknown',
    steps: [
      { r: 'pass', detail: 'RFC 5322 ok' },
      { r: 'pass', detail: 'resolves' },
      { r: 'pass', detail: '2 hosts found' },
      { r: 'warn', detail: 'accept-all server' },
      { r: 'pass', detail: 'not disposable' },
      { r: 'pass', detail: 'personal' },
    ],
  },
];

/* ───────────────── simulated classifier for visitor-typed addresses ─────────────────
   Runs entirely in the browser. It never contacts a mail server — it maps recognisable
   patterns to the same outcomes the real engine reports, so visitors can explore them. */

const TYPO_DOMAINS: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.co': 'gmail.com',
  'gamil.com': 'gmail.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'hotmial.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'outllook.com': 'outlook.com', 'exmaple.com': 'example.com',
  'rediffmial.com': 'rediffmail.com',
};
const DISPOSABLE = /(mailinator|tempmail|temp-mail|10minutemail|guerrillamail|yopmail|trashmail|throwaway|discard|sharklasers)/i;
const ROLE = /^(info|support|admin|sales|hello|contact|noreply|no-reply|team|office|billing|help|marketing|hr)$/i;
const NO_MAIL_TLD = /\.(test|invalid|example|localhost|local)$/i;

function simulate(raw: string): Scenario {
  const email = raw.trim();
  const at = email.split('@');
  const syntaxOk = at.length === 2 && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) && !/\.\.|^\.|\.@/.test(email);
  if (!syntaxOk) {
    const why = at.length > 2 ? 'double “@”' : at.length < 2 ? 'missing “@”' : 'malformed address';
    return { email, verdict: 'invalid', steps: [{ r: 'fail', detail: why }] };
  }
  const [local, domainRaw] = at;
  const domain = domainRaw.toLowerCase();
  const syntax = { r: 'pass' as const, detail: 'RFC 5322 ok' };
  const fix = TYPO_DOMAINS[domain];
  if (fix) return { email, verdict: 'invalid', suggestion: `${local}@${fix}`, steps: [syntax, { r: 'fail', detail: 'NXDOMAIN' }] };
  if (NO_MAIL_TLD.test(domain)) return { email, verdict: 'invalid', steps: [syntax, { r: 'fail', detail: 'no mail service' }] };

  const steps: Scenario['steps'] = [syntax, { r: 'pass', detail: 'resolves' }, { r: 'pass', detail: 'mail servers found' }];
  const catchAll = /catch-?all/i.test(domain);
  steps.push(catchAll ? { r: 'warn', detail: 'accept-all server' } : { r: 'pass', detail: '250 mailbox ok' });
  const disposable = DISPOSABLE.test(domain);
  steps.push(disposable ? { r: 'warn', detail: 'throwaway inbox' } : { r: 'pass', detail: 'not disposable' });
  const role = ROLE.test(local);
  steps.push(role ? { r: 'warn', detail: 'shared inbox' } : { r: 'pass', detail: 'personal' });

  const verdict: Verdict = disposable || role ? 'risky' : catchAll ? 'unknown' : 'valid';
  return { email, verdict, steps };
}

/* ───────────────── live API result → pipeline stages ───────────────── */

const API_VERDICT: Record<string, Verdict> = {
  valid: 'valid',
  invalid: 'invalid',
  do_not_mail: 'invalid',
  risky: 'risky',
  spamtrap: 'invalid',
  abuse: 'risky',
  catch_all: 'unknown',
  accept_all: 'unknown',
  unknown: 'unknown',
};

const shortHost = (h: string) => (h.length > 22 ? `${h.slice(0, 21)}…` : h);

function fromApi(d: ApiResult, ms: number): Scenario {
  const sub = (d.sub_status ?? '').toLowerCase();
  const smtp = (d.smtp_status ?? '').toLowerCase();
  const steps: Scenario['steps'] = [];
  const push = (r: StepResult, detail: string) => steps.push({ r, detail });

  if (/syntax/.test(sub) || (!d.domain && d.status === 'invalid')) {
    push('fail', 'malformed address');
  } else {
    push('pass', 'RFC 5322 ok');
    if (d.typo_domain || /typo/.test(sub)) push('fail', 'likely typo');
    else if (/no_dns|invalid_domain|dns/.test(sub)) push('fail', 'no DNS entries');
    else {
      push('pass', d.domain ? shortHost(d.domain) : 'resolves');
      if (d.mx_found === false) push('fail', 'no MX records');
      else {
        push('pass', d.mx_record ? shortHost(d.mx_record) : 'mail servers found');
        if (smtp === 'valid') push('pass', d.smtp_provider && d.smtp_provider !== 'unknown' ? `mailbox ok · ${d.smtp_provider}` : 'mailbox ok');
        else if (smtp === 'invalid' || /mailbox|not_found|does_not_exist/.test(sub)) push('fail', 'mailbox not found');
        else if (/catch|accept/.test(smtp) || /catch|accept/.test(sub)) push('warn', 'accept-all server');
        else push('warn', smtp ? humanize(smtp).toLowerCase() : 'not confirmed');

        if (steps[steps.length - 1].r !== 'fail') {
          const disposable = /disposable|temporary/.test(sub);
          push(disposable ? 'warn' : 'pass', disposable ? 'throwaway inbox' : 'not disposable');
          const role = /role/.test(sub);
          push(role ? 'warn' : 'pass', role ? 'shared inbox' : d.free_email ? 'personal · free mail' : 'personal');
        }
      }
    }
  }

  return {
    email: d.email,
    verdict: API_VERDICT[d.status?.toLowerCase()] ?? 'unknown',
    label: humanize(d.status),
    reason: sub ? humanize(sub) : undefined,
    suggestion: d.did_you_mean || undefined,
    steps,
    live: true,
    api: d,
    ms,
  };
}

const VERDICT: Record<Verdict, { label: string; icon: LucideIcon; badge: string; dot: string }> = {
  valid: {
    label: 'Valid',
    icon: CheckCircle2,
    badge: 'text-success-700 dark:text-success-300 bg-success-50 dark:bg-success-900/40 border-success-200 dark:border-success-700/60',
    dot: 'bg-success-500',
  },
  invalid: {
    label: 'Invalid',
    icon: XCircle,
    badge: 'text-danger-700 dark:text-danger-300 bg-danger-50 dark:bg-danger-900/40 border-danger-200 dark:border-danger-700/60',
    dot: 'bg-danger-500',
  },
  risky: {
    label: 'Risky',
    icon: AlertTriangle,
    badge: 'text-warning-700 dark:text-warning-300 bg-warning-50 dark:bg-warning-900/40 border-warning-200 dark:border-warning-700/60',
    dot: 'bg-warning-500',
  },
  unknown: {
    label: 'Unknown',
    icon: HelpCircle,
    badge: 'text-ink-700 dark:text-ink-200 bg-ink-100 dark:bg-ink-800 border-ink-200 dark:border-ink-600',
    dot: 'bg-ink-400',
  },
};

/* ───────────────────────── stage node ───────────────────────── */

type NodeState = 'idle' | 'active' | StepResult | 'skip';

const nodeStyle: Record<NodeState, string> = {
  idle: 'border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-900 text-ink-400 dark:text-ink-500',
  active: 'border-transparent bg-gradient-brand text-white shadow-glow',
  pass: 'border-success-300 dark:border-success-600/70 bg-success-50 dark:bg-success-900/40 text-success-600 dark:text-success-400',
  warn: 'border-warning-300 dark:border-warning-600/70 bg-warning-50 dark:bg-warning-900/40 text-warning-600 dark:text-warning-400',
  fail: 'border-danger-300 dark:border-danger-600/70 bg-danger-50 dark:bg-danger-900/40 text-danger-600 dark:text-danger-400',
  skip: 'border-dashed border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-900 text-ink-300 dark:text-ink-600',
};

const cornerBadge: Partial<Record<NodeState, { icon: LucideIcon; cls: string }>> = {
  pass: { icon: Check, cls: 'bg-success-500' },
  warn: { icon: AlertTriangle, cls: 'bg-warning-500' },
  fail: { icon: X, cls: 'bg-danger-500' },
};

function StageNode({ i, state, detail }: { i: number; state: NodeState; detail?: string }) {
  const { icon: Icon, label } = STAGES[i];
  const badge = cornerBadge[state];
  return (
    <li className="relative z-10 flex items-center gap-4 lg:flex-col lg:gap-3 lg:text-center">
      <div className="relative">
        {/* opaque base so the progress track never shows through the tinted node */}
        <span aria-hidden className="absolute inset-0 rounded-2xl bg-white dark:bg-ink-900" />
        {state === 'active' && (
          <span aria-hidden className="absolute inset-0 animate-ping rounded-2xl bg-brand-500/40" />
        )}
        <motion.div
          animate={{ scale: state === 'active' ? 1.08 : 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 18 }}
          className={`relative flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-colors duration-300 ${nodeStyle[state]}`}
        >
          <Icon className="h-5 w-5" />
        </motion.div>
        <AnimatePresence>
          {badge && (
            <motion.span
              key={state}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20 }}
              className={`absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white dark:border-ink-900 text-white ${badge.cls}`}
            >
              <badge.icon className="h-2.5 w-2.5" strokeWidth={3.5} />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="min-w-0">
        <div className={`text-sm font-bold transition-colors ${state === 'skip' ? 'text-ink-400 dark:text-ink-600' : 'text-ink-900 dark:text-white'}`}>
          {label}
        </div>
        <div className="h-4 font-mono text-[11px] text-ink-500 dark:text-ink-400">
          <AnimatePresence mode="wait">
            <motion.span
              key={`${state}-${detail}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="block truncate"
            >
              {state === 'active' ? 'checking…' : state === 'skip' ? detail ?? 'skipped' : state === 'idle' ? 'queued' : detail}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </li>
  );
}

/* ───────────────────────── live result details ───────────────────────── */

function Fact({ icon: Icon, label, value, mono }: { icon: LucideIcon; label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0 rounded-xl border border-ink-200/80 dark:border-ink-800 bg-white/70 dark:bg-ink-950/50 px-3.5 py-3">
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className={`mt-1 truncate text-sm font-semibold text-ink-900 dark:text-white ${mono ? 'font-mono text-[13px]' : ''}`} title={value}>
        {value}
      </div>
    </div>
  );
}

function LiveDetails({ d, ms }: { d: ApiResult; ms: number }) {
  const conf = Math.max(0, Math.min(100, d.confidence ?? 0));
  const confCls = conf >= 80 ? 'from-success-500 to-emerald-400' : conf >= 50 ? 'from-warning-500 to-amber-400' : 'from-danger-500 to-rose-400';
  const provider = d.smtp_provider && d.smtp_provider !== 'unknown' ? humanize(d.smtp_provider) : '—';
  const speed = ms === 0 ? 'instant (repeat)' : `${(ms / 1000).toFixed(ms < 1000 ? 2 : 1)} s${d.cached ? ' · cached' : ''}`;

  return (
    <div className="mt-7 rounded-2xl border border-ink-200/80 dark:border-ink-800 bg-ink-50/70 dark:bg-ink-950/40 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">Confidence</span>
        <span className="text-sm font-bold tabular-nums text-ink-900 dark:text-white">{conf}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-200/70 dark:bg-ink-800">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${confCls}`}
          initial={{ width: 0 }}
          animate={{ width: `${conf}%` }}
          transition={{ duration: 0.8, ease: [0.21, 0.6, 0.35, 1] }}
        />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Fact icon={Server} label="Mail server" value={d.mx_record || (d.mx_found === false ? 'none found' : '—')} mono />
        <Fact icon={ShieldCheck} label="Provider" value={provider} />
        <Fact icon={Mail} label="Mailbox type" value={!d.domain || d.mx_found === undefined ? '—' : d.free_email ? 'Free provider' : 'Business domain'} />
        <Fact icon={Gauge} label="Response" value={speed} />
      </div>
    </div>
  );
}

/* ───────────────────────── free checks ───────────────────────── */

function QuotaMeter({ q }: { q: FreeQuota }) {
  const left = q.remaining;
  return (
    <div className="mb-7 -mt-3 flex flex-col gap-3 rounded-2xl border border-ink-200/80 dark:border-ink-800 bg-gradient-to-r from-brand-50/80 via-white to-accent-50/60 dark:from-brand-950/40 dark:via-ink-900 dark:to-accent-950/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <QuotaRing limit={q.limit} remaining={left} size={40} />
        <div className="text-sm">
          <div className="font-semibold text-ink-900 dark:text-white">
            {left > 0 ? `${left} of ${q.limit} free live checks left today` : 'Free live checks used for today'}
          </div>
          <div className="text-xs text-ink-500 dark:text-ink-400">
            {left > 0
              ? 'Samples replay without using checks. Re-checking an address is free.'
              : `Resets in ${untilText(q.resetAt)}. Samples still replay.`}
          </div>
        </div>
      </div>
      <a
        href={signupHref('free')}
        className="group inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 dark:text-brand-300 transition hover:bg-white/70 dark:hover:bg-ink-800 sm:self-auto"
      >
        <KeyRound className="h-3.5 w-3.5" /> Get {site.freeAccountDaily}/day with a free account
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </a>
    </div>
  );
}

function LimitPanel({ q }: { q: FreeQuota }) {
  return (
    <div className="mt-7 grid items-center gap-6 overflow-hidden rounded-2xl border border-brand-200/80 dark:border-brand-900/70 bg-gradient-to-br from-brand-50 via-white to-accent-50 dark:from-brand-950/50 dark:via-ink-900 dark:to-accent-950/40 p-5 sm:grid-cols-[150px_1fr] sm:p-6">
      <LimitArt className="mx-auto w-32 sm:w-full" />
      <div>
        <h3 className="text-lg font-bold text-ink-900 dark:text-white">You've used today's {q.limit} free live checks</h3>
        <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">
          A free account gives you <strong>{site.freeAccountDaily} checks a day</strong>, an API key and bulk lists on paid plans.
          Or come back in <span className="font-semibold tabular-nums">{untilText(q.resetAt)}</span>.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={signupHref('free')}
            className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:brightness-110"
          >
            <KeyRound className="h-4 w-4" /> Get free account
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </a>
          {site.loginUrl && (
            <a
              href={site.loginUrl}
              {...externalProps(site.loginUrl)}
              className="inline-flex items-center gap-2 rounded-xl border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-900 px-4 py-2.5 text-sm font-semibold text-ink-800 dark:text-ink-100 transition hover:border-brand-300"
            >
              <LogIn className="h-4 w-4" /> Log in
            </a>
          )}
          <a href="#pricing" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:underline">
            See plans
          </a>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── section ───────────────────────── */

type Phase = 'typing' | 'running' | 'done';
const STEP_MS = 620;
/** Live results resolve faster: the visitor is waiting on a real answer. */
const LIVE_STEP_MS = 120;
const HOLD_MS = 2600;

/** Auto-playing, clickable simulation of an address moving through the verification layers. */
export function VerificationPipeline() {
  const reduce = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, '0px');

  // reduced motion: start on a finished result and never auto-advance
  const [sc, setSc] = useState(0);
  const [phase, setPhase] = useState<Phase>(reduce ? 'done' : 'typing');
  const [typed, setTyped] = useState(reduce ? SCENARIOS[0].email.length : 0);
  const [resolved, setResolved] = useState(reduce ? SCENARIOS[0].steps.length : 0);
  const [recent, setRecent] = useState<{ id: number; email: string; verdict: Verdict; label: string; live?: boolean }[]>([]);
  const [custom, setCustom] = useState<Scenario | null>(null);
  const [draft, setDraft] = useState('');
  const runId = useRef(0);
  const liveRun = useRef(0);
  const quota = useFreeQuota();

  // a visitor-typed address takes over; auto-play resumes when a sample chip is picked
  const s = custom ?? SCENARIOS[sc];

  function restart(len: number) {
    if (reduce) {
      setTyped(len);
      setPhase('done');
      return false;
    }
    setTyped(0);
    setResolved(0);
    setPhase('typing');
    return true;
  }

  function pushRecent(x: Scenario) {
    const id = ++runId.current;
    setRecent((r) => [{ id, email: x.email, verdict: x.verdict, label: x.label ?? VERDICT[x.verdict].label, live: x.live }, ...r].slice(0, 4));
  }

  async function runCustom(address: string) {
    const email = address.trim();
    if (!email) return;
    const token = ++liveRun.current;

    if (!LIVE_VALIDATION) {
      const scenario = simulate(email);
      setCustom(scenario);
      if (!restart(scenario.email.length)) setResolved(scenario.steps.length);
      return;
    }

    // out of free checks: show the upgrade panel without a request (repeats are still free)
    if (quota.remaining <= 0 && !isCached(email)) {
      setCustom({ email, verdict: 'unknown', steps: [], live: true, limit: true });
      setTyped(email.length);
      setPhase('done');
      return;
    }

    // fire the request first; the typing animation runs while it is in flight
    const request = validateEmail(email);
    setCustom({ email, verdict: 'unknown', steps: [], live: true, pending: true });
    setResolved(0);
    restart(email.length);

    const out = await request;
    if (token !== liveRun.current) return; // a newer run took over
    if (!out.ok) {
      if (out.error === 'superseded') return;
      setCustom({ email, verdict: 'unknown', steps: [], live: true, ...(out.limit ? { limit: true } : { error: out.error }) });
      setTyped(email.length);
      setPhase('done');
      return;
    }
    const result = fromApi(out.data, out.ms);
    setCustom(result);
    if (reduce) {
      setResolved(result.steps.length);
      setPhase('done');
      pushRecent(result);
    }
  }

  useEffect(() => {
    const onVerify = (e: Event) => {
      const address = (e as CustomEvent<string>).detail ?? '';
      setDraft(address);
      runCustom(address);
    };
    window.addEventListener(VERIFY_EVENT, onVerify);
    return () => window.removeEventListener(VERIFY_EVENT, onVerify);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    runCustom(draft);
  };

  function play(i: number) {
    liveRun.current++; // abandon any live check still in flight
    setCustom(null);
    setSc(i);
    if (reduce) {
      setTyped(SCENARIOS[i].email.length);
      setResolved(SCENARIOS[i].steps.length);
      setPhase('done');
      return;
    }
    setTyped(0);
    setResolved(0);
    setPhase('typing');
  }

  useEffect(() => {
    if (!inView || reduce) return;
    let t: number;
    if (phase === 'typing') {
      if (typed < s.email.length) t = window.setTimeout(() => setTyped((n) => n + 1), s.live ? 12 : 24);
      else t = window.setTimeout(() => setPhase('running'), s.live ? 120 : 280);
    } else if (phase === 'running') {
      if (s.pending) return; // first stage keeps pulsing until the live answer arrives
      t = window.setTimeout(() => {
        const next = resolved + 1;
        setResolved(next);
        if (s.steps[resolved].r === 'fail' || next >= s.steps.length) {
          setPhase('done');
          pushRecent(s);
        }
      }, s.live ? LIVE_STEP_MS : STEP_MS);
    } else if (!custom) {
      t = window.setTimeout(() => play((sc + 1) % SCENARIOS.length), HOLD_MS);
    }
    return () => window.clearTimeout(t);
    // play() only calls state setters; listing it would restart the timers every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, phase, typed, resolved, sc, custom]);

  const stateOf = (i: number): NodeState => {
    if (s.error || s.limit) return 'skip';
    if (i < resolved) return s.steps[i].r;
    if (phase === 'running' && i === resolved) return 'active';
    if (phase === 'done') return 'skip';
    return 'idle';
  };
  const activeIdx = phase === 'running' ? resolved : resolved - 1;
  const progress = Math.max(0, Math.min(1, activeIdx / (STAGES.length - 1)));
  const failed = phase === 'done' && s.steps.some((x) => x.r === 'fail');
  const fillCls = failed ? 'from-brand-500 to-danger-500' : 'from-brand-500 via-accent-500 to-cyan-400';
  const V = VERDICT[s.verdict];
  const finished = phase === 'done' && !s.pending;
  const verdictText = s.label ?? V.label;

  return (
    <section id="demo" aria-labelledby="pipeline-heading" className="relative scroll-mt-20 py-14 sm:py-20">
      <div className="section-shell">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <h2 id="pipeline-heading" className="text-2xl/[1.25] sm:text-3xl/[1.2] font-bold tracking-[-0.02em] text-ink-900 dark:text-white">
            Watch an address get <span className="text-gradient-flow">verified</span>
          </h2>
          <p className="mt-2 text-sm sm:text-base text-ink-500 dark:text-ink-400">
            {LIVE_VALIDATION
              ? 'Six layers run on every address. Replay a sample, or type any address to check it live.'
              : 'Six layers run on every address, and the first hard failure stops it. Try one of the samples, or type your own.'}
          </p>
        </div>

        <div
          ref={cardRef}
          className="border-beam relative mx-auto max-w-6xl rounded-3xl border border-ink-200/80 dark:border-ink-800 bg-white/80 dark:bg-ink-900/70 shadow-lift backdrop-blur-xl"
        >
          {/* header: status + scenario picker */}
          <div className="flex flex-col gap-3 border-b border-ink-200/70 dark:border-ink-800 px-5 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success-500" />
              </span>
              Verification pipeline
              {LIVE_VALIDATION ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-success-300 dark:border-success-700/70 bg-success-50 dark:bg-success-900/30 px-2 py-0.5 text-[10px] normal-case tracking-normal text-success-700 dark:text-success-300">
                  <Zap className="h-3 w-3" /> Live · SaralMailer API
                </span>
              ) : (
                <span className="rounded-full border border-ink-200 dark:border-ink-700 px-2 py-0.5 text-[10px] normal-case tracking-normal">
                  sample · simulated
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Replay a sample address">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400 dark:text-ink-500">Samples</span>
              {SCENARIOS.map((x, i) => (
                <button
                  key={x.email}
                  onClick={() => play(i)}
                  aria-pressed={!custom && i === sc}
                  title={x.email}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    !custom && i === sc
                      ? 'border-brand-400 dark:border-accent-500/70 bg-brand-50 dark:bg-accent-900/30 text-brand-700 dark:text-accent-200'
                      : 'border-ink-200 dark:border-ink-700 text-ink-600 dark:text-ink-300 hover:border-brand-300 dark:hover:border-ink-500'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${VERDICT[x.verdict].dot}`} />
                  {x.email.split('@')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="px-5 py-6 sm:px-7 sm:py-8">
            {/* try-your-own input */}
            <form onSubmit={onSubmit} className="mb-7 flex flex-col gap-2.5 sm:flex-row" noValidate>
              <label htmlFor="pipeline-email" className="sr-only">
                {LIVE_VALIDATION ? 'Email address to check live' : 'Email address to run through the simulated pipeline'}
              </label>
              <input
                id="pipeline-email"
                type="email"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={LIVE_VALIDATION ? 'Type any email address to check it live' : 'Type any address — e.g. name@gmial.com'}
                maxLength={254}
                className="min-w-0 flex-1 rounded-xl border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-950 px-4 py-3 font-mono text-sm text-ink-900 dark:text-white placeholder:font-sans placeholder:text-ink-500 dark:placeholder:text-ink-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                type="submit"
                disabled={!draft.trim() || Boolean(s.pending)}
                className="inline-flex min-w-[150px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-6 py-3 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {s.pending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Checking…
                  </>
                ) : (
                  <>
                    {LIVE_VALIDATION ? 'Check live' : 'Run checks'} <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
            {LIVE_VALIDATION && <QuotaMeter q={quota} />}

            {/* address being checked + verdict */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">
                  {finished ? 'Checked' : 'Checking'}
                  {LIVE_VALIDATION && !s.live && (
                    <span className="rounded-full border border-ink-200 dark:border-ink-700 px-2 py-0.5 text-[10px] normal-case tracking-normal text-ink-500 dark:text-ink-400">
                      sample replay · simulated
                    </span>
                  )}
                  {s.live && finished && !s.error && !s.limit && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-50 dark:bg-success-900/30 px-2 py-0.5 text-[10px] normal-case tracking-normal text-success-700 dark:text-success-300">
                      <Zap className="h-3 w-3" /> live result
                    </span>
                  )}
                </div>
                <div className="mt-1 flex h-8 items-center font-mono text-lg sm:text-2xl font-semibold text-ink-900 dark:text-white">
                  <span className="truncate">{s.email.slice(0, typed)}</span>
                  {phase === 'typing' && <span aria-hidden className="ml-0.5 inline-block h-6 w-[2px] animate-pulse bg-brand-500" />}
                </div>
                <span className="sr-only" aria-live="polite">
                  {s.limit
                    ? `Free live checks used for today. Resets in ${untilText(quota.resetAt)}.`
                    : s.error
                    ? `${s.email}: ${s.error}`
                    : finished
                      ? `${s.email}: ${verdictText}${s.reason ? `, ${s.reason}` : ''}${s.suggestion ? `. Did you mean ${s.suggestion}?` : ''}`
                      : ''}
                </span>
              </div>

              <div className="flex min-h-[52px] shrink-0 flex-col items-start gap-1.5 sm:items-end">
                <AnimatePresence mode="wait">
                  {finished && s.limit ? (
                    <motion.span
                      key="limit"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/50 px-3.5 py-1.5 text-sm font-bold text-brand-700 dark:text-brand-300"
                    >
                      <Clock className="h-4 w-4" /> Daily free limit reached
                    </motion.span>
                  ) : finished && s.error ? (
                    <motion.span
                      key="error"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-danger-200 dark:border-danger-700/60 bg-danger-50 dark:bg-danger-900/40 px-3.5 py-1.5 text-sm font-bold text-danger-700 dark:text-danger-300"
                    >
                      <AlertTriangle className="h-4 w-4" /> Check failed
                    </motion.span>
                  ) : finished ? (
                    <motion.div
                      key={`v-${runId.current}-${sc}`}
                      initial={{ opacity: 0, scale: 0.85, filter: 'blur(6px)' }}
                      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                      className="flex flex-col items-start gap-1.5 sm:items-end"
                    >
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold ${V.badge}`}>
                        <V.icon className="h-4 w-4" /> {verdictText}
                      </span>
                      {s.reason && (
                        <span className="text-xs font-medium text-ink-500 dark:text-ink-400">{s.reason}</span>
                      )}
                      {s.suggestion && (
                        <span className="inline-flex items-center gap-1 text-xs text-ink-500 dark:text-ink-400">
                          <SpellCheck className="h-3.5 w-3.5 text-brand-500" />
                          {s.live ? (
                            <button
                              type="button"
                              onClick={() => {
                                setDraft(s.suggestion!);
                                runCustom(s.suggestion!);
                              }}
                              className="rounded text-left hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                            >
                              Did you mean <span className="font-mono font-semibold text-brand-600 dark:text-brand-400">{s.suggestion}</span>?{' '}
                              <span className="font-semibold text-brand-600 dark:text-brand-400">Check it →</span>
                            </button>
                          ) : (
                            <span>
                              Did you mean{' '}
                              <span className="font-mono font-semibold text-brand-600 dark:text-brand-400">{s.suggestion.split('@')[1]}</span>?
                            </span>
                          )}
                        </span>
                      )}
                    </motion.div>
                  ) : (
                    <motion.span
                      key="pending"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="inline-flex items-center gap-2 rounded-full border border-dashed border-ink-300 dark:border-ink-600 px-3.5 py-1.5 text-sm font-semibold text-ink-500 dark:text-ink-400"
                    >
                      {s.pending ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-500" /> Checking live…
                        </>
                      ) : (
                        <>
                          <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" /> Awaiting verdict
                        </>
                      )}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* pipeline */}
            <div className="relative mt-8">
              {/* horizontal track (desktop): spans node centres of a 6-column grid */}
              <div aria-hidden className="absolute left-[8.33%] right-[8.33%] top-6 hidden h-1 -translate-y-1/2 rounded-full bg-ink-100 dark:bg-ink-800 lg:block">
                <motion.div
                  className={`h-full origin-left rounded-full bg-gradient-to-r ${fillCls} shadow-[0_0_12px_rgba(139,92,246,0.55)]`}
                  initial={false}
                  animate={{ scaleX: progress }}
                  transition={{ duration: 0.5, ease: 'easeInOut' }}
                />
              </div>
              {/* vertical track (mobile) */}
              <div aria-hidden className="absolute bottom-6 left-6 top-6 w-1 -translate-x-1/2 rounded-full bg-ink-100 dark:bg-ink-800 lg:hidden">
                <motion.div
                  className={`h-full w-full origin-top rounded-full bg-gradient-to-b ${fillCls}`}
                  initial={false}
                  animate={{ scaleY: progress }}
                  transition={{ duration: 0.5, ease: 'easeInOut' }}
                />
              </div>

              <ol className="grid gap-5 lg:grid-cols-6 lg:gap-2">
                {STAGES.map((_, i) => (
                  <StageNode key={i} i={i} state={stateOf(i)} detail={s.error || s.limit ? '—' : s.steps[i]?.detail} />
                ))}
              </ol>
            </div>

            <AnimatePresence initial={false}>
              {finished && s.limit && (
                <motion.div
                  key="limit"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <LimitPanel q={quota} />
                </motion.div>
              )}
              {finished && s.error && (
                <motion.div
                  key="err"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-7 flex flex-col gap-3 rounded-2xl border border-danger-200 dark:border-danger-800/70 bg-danger-50/70 dark:bg-danger-900/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-danger-700 dark:text-danger-300">{s.error}</p>
                    <button
                      type="button"
                      onClick={() => runCustom(s.email)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-danger-300 dark:border-danger-700 px-3 py-1.5 text-xs font-semibold text-danger-700 dark:text-danger-300 hover:bg-white/60 dark:hover:bg-danger-900/40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Try again
                    </button>
                  </div>
                </motion.div>
              )}
              {finished && s.api && resolved >= s.steps.length && (
                <motion.div
                  key={`details-${s.api.email}`}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35 }}
                  className="overflow-hidden"
                >
                  <LiveDetails d={s.api} ms={s.ms ?? 0} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* recent results feed */}
            <div className="mt-8 flex flex-col gap-3 border-t border-ink-200/70 dark:border-ink-800 pt-5 sm:flex-row sm:items-center">
              <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">
                Recent results
              </span>
              <ul className="flex min-h-[30px] flex-wrap gap-2">
                <AnimatePresence initial={false} mode="popLayout">
                  {recent.length === 0 && (
                    <motion.li key="empty" exit={{ opacity: 0 }} className="self-center text-xs text-ink-500 dark:text-ink-400">
                      Results will appear here as addresses finish.
                    </motion.li>
                  )}
                  {recent.map((r) => (
                    <motion.li
                      key={r.id}
                      layout
                      initial={{ opacity: 0, x: -16, scale: 0.9 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                      className="inline-flex items-center gap-2 rounded-full border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-950/60 px-3 py-1 text-xs"
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${VERDICT[r.verdict].dot}`} />
                      <span className="max-w-[180px] truncate font-mono text-ink-600 dark:text-ink-300">{r.email}</span>
                      <span className="font-semibold text-ink-900 dark:text-white">{r.label}</span>
                      {r.live && <Zap aria-label="live result" className="h-3 w-3 text-success-500" />}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
