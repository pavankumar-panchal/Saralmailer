import { proofFrom } from '@/lib/proof';
import { useSyncExternalStore } from 'react';
import { site } from '@/config/site';

/** Response of the SaralMailer validation API (fields beyond email/status are optional). */
export type ApiResult = {
  email: string;
  result?: string;
  status: string;
  sub_status?: string;
  confidence?: number;
  cached?: boolean;
  checked_at?: string;
  mx_found?: boolean;
  mx_record?: string;
  free_email?: boolean;
  smtp_status?: string;
  smtp_provider?: string;
  domain?: string;
  did_you_mean?: string;
  typo_domain?: boolean;
};

export type ValidateOutcome =
  | { ok: true; data: ApiResult; ms: number }
  | { ok: false; error: string; limit?: boolean };

/** True when a live endpoint is configured; otherwise the demo stays a simulation. */
export const LIVE_VALIDATION = Boolean(site.verifyApiUrl);

/* ───────────────────────── free daily checks ─────────────────────────
   The proxy is the source of truth (X-Free-* headers); this mirror only lets the page
   show the right number before the first request and across reloads. */

export type FreeQuota = { limit: number; remaining: number; resetAt: number; known: boolean };

const QUOTA_KEY = 'saralmailer-free-quota';
const listeners = new Set<() => void>();

/** Next midnight in India (the proxy resets at 00:00 IST). */
function nextIstMidnight(now = Date.now()) {
  const IST = 5.5 * 3600_000;
  const day = 86_400_000;
  return Math.floor((now + IST) / day) * day + day - IST;
}

function fresh(): FreeQuota {
  return { limit: site.freeChecksPerDay, remaining: site.freeChecksPerDay, resetAt: nextIstMidnight(), known: false };
}

function load(): FreeQuota {
  try {
    const q = JSON.parse(localStorage.getItem(QUOTA_KEY) ?? 'null') as FreeQuota | null;
    if (q && typeof q.remaining === 'number' && q.resetAt > Date.now()) return q;
  } catch {
    /* storage blocked or corrupt: start fresh */
  }
  return fresh();
}

let quota: FreeQuota = typeof window === 'undefined' ? fresh() : load();

function setQuota(q: FreeQuota) {
  quota = q;
  try {
    localStorage.setItem(QUOTA_KEY, JSON.stringify(q));
  } catch {
    /* private mode: keep it in memory */
  }
  listeners.forEach((l) => l());
}

function readQuotaHeaders(res: Response) {
  const limit = Number(res.headers.get('X-Free-Limit'));
  const remaining = Number(res.headers.get('X-Free-Remaining'));
  const reset = Number(res.headers.get('X-Free-Reset'));
  if (!res.headers.has('X-Free-Remaining') || Number.isNaN(remaining)) return;
  setQuota({
    limit: Number.isFinite(limit) && limit > 0 ? limit : quota.limit,
    remaining: Math.max(0, remaining),
    resetAt: reset > 0 ? reset * 1000 : nextIstMidnight(),
    known: true,
  });
}

/** Live view of the visitor's free checks for today. */
export function useFreeQuota(): FreeQuota {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      if (quota.resetAt <= Date.now()) quota = fresh(); // a new day began while the page was open
      return quota;
    },
    () => quota,
  );
}

/* ───────────────────────── request ───────────────────────── */

const TIMEOUT_MS = 25_000;
const cache = new Map<string, ApiResult>();
let inflight: AbortController | null = null;

/** True when this address has already been answered on this page (re-checks are free). */
export const isCached = (email: string) => cache.has(email.trim().toLowerCase());

/**
 * Validate one address through the site's proxy. Results are cached per page view,
 * and a newer call aborts the previous one so only the latest answer is shown.
 */
export async function validateEmail(raw: string): Promise<ValidateOutcome> {
  const email = raw.trim();
  const key = email.toLowerCase();
  const hit = cache.get(key);
  if (hit) return { ok: true, data: hit, ms: 0 };
  if (!site.verifyApiUrl) return { ok: false, error: 'Live validation is not configured.' };

  inflight?.abort();
  const ctrl = new AbortController();
  inflight = ctrl;
  const timer = window.setTimeout(() => ctrl.abort('timeout'), TIMEOUT_MS);
  const t0 = performance.now();

  try {
    const url = `${site.verifyApiUrl}?email=${encodeURIComponent(email)}`;
    // the unlimited local forwarder (vite.config.ts) talks to the API itself, which has no bot check
    const proof = site.verifyApiUrl === '/api/validate' ? '' : await proofFrom(`${site.verifyApiUrl}?challenge=1`, ctrl.signal);
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json', 'X-SM-Proof': proof } });
    readQuotaHeaders(res);
    const body = await res.json().catch(() => null);
    const err = body?.error;
    if (res.status === 429 && err?.code === 'free_limit_reached') {
      setQuota({ ...quota, remaining: 0, resetAt: err.reset_at ? err.reset_at * 1000 : quota.resetAt, known: true });
      return { ok: false, limit: true, error: err.message };
    }
    if (res.status === 429) return { ok: false, error: err?.message ?? 'Too many checks in a short time — please wait a minute and try again.' };
    if (!res.ok || !body || typeof body.status !== 'string') {
      const msg = err?.message ?? err;
      return { ok: false, error: typeof msg === 'string' ? msg : `The validation service returned an error (${res.status}).` };
    }
    cache.set(key, body as ApiResult);
    return { ok: true, data: body as ApiResult, ms: Math.round(performance.now() - t0) };
  } catch {
    if (ctrl.signal.aborted && ctrl.signal.reason !== 'timeout') return { ok: false, error: 'superseded' };
    if (ctrl.signal.reason === 'timeout') return { ok: false, error: 'The check took too long. Please try again.' };
    return { ok: false, error: 'Could not reach the validation service. Check your connection and try again.' };
  } finally {
    window.clearTimeout(timer);
    if (inflight === ctrl) inflight = null;
  }
}

/** "role_based" → "Role based" */
export const humanize = (s?: string) => (s ? s.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '');

/** "in 6 h 12 min" until `ts` (ms). */
export function untilText(ts: number, now = Date.now()) {
  const mins = Math.max(1, Math.round((ts - now) / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
