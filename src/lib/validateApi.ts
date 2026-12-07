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
  | { ok: false; error: string };

/** True when a live endpoint is configured; otherwise the demo stays a simulation. */
export const LIVE_VALIDATION = Boolean(site.verifyApiUrl);

const TIMEOUT_MS = 20_000;
const cache = new Map<string, ApiResult>();
let inflight: AbortController | null = null;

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
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    const body = await res.json().catch(() => null);
    if (res.status === 429) return { ok: false, error: 'Too many checks in a short time — please wait a minute and try again.' };
    if (!res.ok || !body || typeof body.status !== 'string') {
      const msg = body?.error?.message ?? body?.error;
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
