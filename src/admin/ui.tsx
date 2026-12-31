import { useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, Copy, Eye, EyeOff, Inbox, Loader2, X, type LucideIcon } from 'lucide-react';
import { inputCls, label, num, STATUS_TONE, type Tone } from './lib';

const TONE: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:ring-brand-900',
  success: 'bg-success-50 text-success-700 ring-success-200 dark:bg-success-900/30 dark:text-success-300 dark:ring-success-800',
  warning: 'bg-warning-50 text-warning-700 ring-warning-200 dark:bg-warning-900/30 dark:text-warning-300 dark:ring-warning-800',
  danger: 'bg-danger-50 text-danger-700 ring-danger-200 dark:bg-danger-900/30 dark:text-danger-300 dark:ring-danger-800',
  fuchsia: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200 dark:bg-fuchsia-900/30 dark:text-fuchsia-300 dark:ring-fuchsia-800',
  ink: 'bg-ink-100 text-ink-700 ring-ink-200 dark:bg-ink-800 dark:text-ink-200 dark:ring-ink-700',
};

export function Badge({ tone = 'ink', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${TONE[tone]} ${className}`}>{children}</span>;
}
export const StatusBadge = ({ s }: { s?: string | null }) => <Badge tone={STATUS_TONE[s ?? ''] ?? 'ink'}>{label(s)}</Badge>;

/* ───────────────────────── layout pieces ───────────────────────── */

export function Card({ title, action, children, className = '', pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`rounded-2xl border border-ink-200/80 bg-white shadow-soft dark:border-ink-800 dark:bg-ink-900 ${className}`}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-5 py-3.5 dark:border-ink-800">
          <h2 className="text-sm font-bold text-ink-900 dark:text-white">{title}</h2>
          {action}
        </header>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

export function Stat({ icon: Icon, label: l, value, sub, tone = 'brand' }: { icon: LucideIcon; label: string; value: ReactNode; sub?: ReactNode; tone?: 'brand' | 'success' | 'warning' | 'fuchsia' | 'danger' }) {
  const grad = { brand: 'from-brand-500 to-accent-500', success: 'from-success-500 to-emerald-400', warning: 'from-warning-500 to-orange-400', fuchsia: 'from-fuchsia-500 to-accent-500', danger: 'from-danger-500 to-rose-400' }[tone];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-200/80 bg-white p-4 shadow-soft dark:border-ink-800 dark:bg-ink-900">
      <div className={`absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-to-br ${grad} opacity-10`} />
      <div className="flex items-center gap-2 text-xs font-semibold text-ink-500 dark:text-ink-400">
        <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br ${grad} text-white`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        {l}
      </div>
      <div className="mt-3 text-2xl font-extrabold tabular-nums tracking-tight text-ink-900 dark:text-white">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-ink-500 dark:text-ink-400">{sub}</div>}
    </div>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return <Loader2 className={`h-5 w-5 animate-spin text-brand-500 ${className}`} />;
}
export function Loading() {
  return (
    <div className="flex items-center justify-center py-20">
      <Spinner />
    </div>
  );
}
export function Empty({ text, icon: Icon = Inbox }: { text: string; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-ink-500 dark:text-ink-400">
      <Icon className="h-8 w-8 text-ink-300 dark:text-ink-600" />
      {text}
    </div>
  );
}
export function ErrorNote({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-sm text-danger-700 dark:border-danger-800 dark:bg-danger-900/30 dark:text-danger-300">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {text}
    </div>
  );
}

/* ───────────────────────── controls ───────────────────────── */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md'; loading?: boolean; icon?: LucideIcon };
export function Btn({ variant = 'secondary', size = 'md', loading, icon: Icon, children, className = '', disabled, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-glow hover:brightness-110',
    secondary: 'border border-ink-200 bg-white text-ink-800 hover:border-brand-300 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100 dark:hover:border-ink-500',
    ghost: 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800',
    danger: 'border border-danger-200 bg-white text-danger-700 hover:bg-danger-50 dark:border-danger-800 dark:bg-ink-900 dark:text-danger-300 dark:hover:bg-danger-900/30',
  }[variant];
  const s = size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm';
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-50 ${v} ${s} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {children}
    </button>
  );
}


export function Field({ label: l, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-ink-700 dark:text-ink-300">{l}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink-500 dark:text-ink-400">{hint}</span>}
    </label>
  );
}
/** A text box; a password box also has a button that shows what is typed. */
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  const cls = `${inputCls} ${props.className ?? ''}`;
  if (props.type !== 'password') return <input {...props} className={cls} />;
  const Icon = show ? EyeOff : Eye;
  return (
    <span className="relative block">
      <input {...props} type={show ? 'text' : 'password'} className={`${cls} pr-10`} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-400 hover:text-brand-600">
        <Icon className="h-4 w-4" />
      </button>
    </span>
  );
}

export function Toggle({ on, onChange, disabled, name }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; name?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={name}
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-50 ${on ? 'bg-gradient-to-r from-brand-600 to-accent-600' : 'bg-ink-200 dark:bg-ink-700'}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${on ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
    </button>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 30, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-ink-200 bg-white p-6 shadow-2xl dark:border-ink-800 dark:bg-ink-900 sm:rounded-3xl ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 className="text-lg font-bold text-ink-900 dark:text-white">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Shows a new API key once, with copy and a clear warning. */
export function KeyReveal({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl border border-success-200 bg-success-50 p-4 dark:border-success-800 dark:bg-success-900/20">
      <div className="text-sm font-bold text-success-800 dark:text-success-200">Copy this key now — it is shown only once.</div>
      <div className="mt-2 flex items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-ink-900 ring-1 ring-success-200 dark:bg-ink-950 dark:text-white dark:ring-success-800">{value}</code>
        <Btn
          size="sm"
          icon={copied ? Check : Copy}
          onClick={() => {
            navigator.clipboard?.writeText(value).catch(() => {});
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </Btn>
      </div>
      <p className="mt-2 text-[11px] text-success-700 dark:text-success-300">It is stored hashed. If it is lost, revoke it and create a new one.</p>
    </div>
  );
}

/** Pager for long tables. */
export function Pager({ page, per, total, onPage }: { page: number; per: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / per));
  return (
    <div className="flex items-center justify-between gap-2 border-t border-ink-100 px-5 py-3 text-xs text-ink-500 dark:border-ink-800 dark:text-ink-400">
      <span>
        {num(total)} total · page {page} of {pages}
      </span>
      <div className="flex gap-1.5">
        <Btn size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Btn>
        <Btn size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </Btn>
      </div>
    </div>
  );
}

/** Page title row used by every page. */
export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white">{title}</h1>
        {sub && <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

