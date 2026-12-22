import { useEffect, useState } from 'react';

/* ───────────────────────── formatting ───────────────────────── */

export const n = (v: unknown) => Number(v ?? 0);
export const num = (v: unknown) => n(v).toLocaleString('en-IN');
export function when(ts?: string | null) {
  if (!ts) return '—';
  const d = new Date(ts.replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? ts : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
export function ago(ts?: string | null) {
  if (!ts) return 'never';
  const s = Math.max(0, (Date.now() - new Date(ts.replace(' ', 'T')).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
export const shortDay = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

/* ───────────────────────── tones ───────────────────────── */

export type Tone = 'brand' | 'success' | 'warning' | 'danger' | 'fuchsia' | 'ink';
export const STATUS_TONE: Record<string, Tone> = {
  valid: 'success', active: 'success', result: 'success',
  invalid: 'danger', error: 'danger', blocked: 'danger', revoked: 'danger', disabled: 'danger',
  risky: 'warning', burst_limit: 'warning', suspended: 'warning', catch_all: 'warning',
  do_not_mail: 'fuchsia', spamtrap: 'fuchsia',
  free_limit: 'brand', owner: 'brand', admin: 'brand',
};
export const STATUS_COLOR: Record<string, string> = {
  valid: '#10b981', invalid: '#ef4444', risky: '#f59e0b', do_not_mail: '#d946ef', unknown: '#94a3b8',
  free_limit: '#3186fc', burst_limit: '#f97316', blocked: '#64748b', error: '#e11d48', catch_all: '#eab308',
};
export const label = (s?: string | null) => (s ? s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '—');

export const inputCls =
  'w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-ink-700 dark:bg-ink-950 dark:text-white';

/** Tiny fetch hook: data, error, loading and a reload function. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    fn()
      .then((d) => live && (setData(d), setError(null)))
      .catch((e: Error) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, reload: () => setTick((t) => t + 1), setData };
}


export const go = (path: string) => {
  window.location.hash = `/${path}`;
};

/** Filter-bar selects: same look as inputs, natural width. */
export const selectCls = inputCls.replace('w-full ', '') + ' w-auto';

/** Daily series with every day present (missing days as zeros), oldest first. */
export function fillDays<T extends { day: string }>(rows: T[], days: number, empty: Omit<T, 'day'>): T[] {
  const byDay = new Map(rows.map((r) => [r.day.slice(0, 10), r]));
  const out: T[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toLocaleDateString('en-CA');
    out.push(byDay.get(key) ?? ({ ...empty, day: key } as T));
  }
  return out;
}
