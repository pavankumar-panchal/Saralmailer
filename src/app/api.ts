import { site } from '@/config/site';
import { proofFrom } from '@/lib/proof';

export type User = {
  name: string;
  email: string;
  plan: string;
  status: string;
  daily_limit: number;
  used_today: number;
  remaining: number;
  max_per_upload: number;
};

export type Result = {
  id: string;
  email: string;
  result: 'valid' | 'invalid' | null;
  status: string;
  sub_status?: string | null;
  confidence?: number | null;
  did_you_mean?: string | null;
  smtp_provider?: string | null;
};

export type Job = {
  id: string;
  name?: string;
  status: string;
  total: number;
  processed: number;
  valid: number;
  invalid: number;
  percent: number;
  created_at: string | null;
};

/** A list that was just accepted: how many addresses it held, and how many did not fit under the limit. */
export type Submitted = Job & { in_list: number; skipped: number };

export type HistoryRow = {
  id: number;
  email: string;
  kind: 'single' | 'bulk';
  list: string | null;
  job: string;
  status: string | null;
  sub_status: string | null;
  confidence: number | null;
  at: string;
};
export type History = { rows: HistoryRow[]; total: number; per_page: number; summary: { total: number; valid: number; invalid: number; single: number; bulk: number } };

export type Plan = { id: string; name: string; monthly: number; yearly: number; daily: number; per_list: number; lists_at_once: number };
export type Order = { id: number; plan: string; period: string; total_paise: number; payment_id: string | null; paid_at: string; paid_until: string };
export type Plans = { plans: Plan[]; gst: number; online: boolean; current: { plan: string; paid_until: string } | null; orders: Order[] };
export type Checkout = { key_id: string; order_id: string; amount: number; name: string; email: string; description: string };

export class ApiError extends Error {
  constructor(message: string, public status: number, public code: string) {
    super(message);
  }
}

const TOKEN_KEY = 'sm-user-token';
export const LOGOUT_EVENT = 'sm-user-logout';
export const USER_EVENT = 'sm-user-changed';

export const session = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, t);
    } catch {
      /* private mode */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

type Query = Record<string, string | number | undefined>;

/** Requests anyone can send without signing in: each needs a solved bot check. */
const GUARDED = ['signup', 'login', 'forgot'];

function url(r: string, query: Query = {}) {
  const u = new URL(site.userApiUrl, window.location.href);
  u.searchParams.set('r', r);
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== '') u.searchParams.set(k, String(v));
  return u.toString();
}

const auth = (): Record<string, string> => {
  const t = session.get();
  return t ? { Authorization: `Bearer ${t}` } : {};
};

async function send(r: string, init: RequestInit, query?: Query): Promise<Response> {
  try {
    return await fetch(url(r, query), init);
  } catch {
    throw new ApiError('Could not reach the server. Check your connection.', 0, 'network');
  }
}

async function read<T>(r: string, res: Response): Promise<T> {
  const data = await res.json().catch(() => null);
  if (res.status === 401 && r !== 'login') {
    session.clear();
    window.dispatchEvent(new Event(LOGOUT_EVENT));
  }
  if (!res.ok) throw new ApiError(data?.error?.message ?? `Request failed (${res.status}).`, res.status, data?.error?.code ?? 'error');
  // every answer to a check carries the account: the meter follows without asking again
  if (data?.user) window.dispatchEvent(new CustomEvent<User>(USER_EVENT, { detail: data.user }));
  return data as T;
}

/** A body makes it a POST (the server's firewall rejects empty ones, so one is always sent). */
export async function api<T>(r: string, opts: { body?: unknown; query?: Query } = {}): Promise<T> {
  const post = opts.body !== undefined;
  let body = opts.body;
  if (GUARDED.includes(r)) {
    const pow = await proofFrom(url('challenge')).catch((e: Error) => {
      throw new ApiError(e.message, 0, 'bot_check');
    });
    body = { ...(body as object), pow };
  }
  const res = await send(
    r,
    { method: post ? 'POST' : 'GET', headers: { ...(post ? { 'Content-Type': 'application/json' } : {}), ...auth() }, body: post ? JSON.stringify(body) : undefined },
    opts.query,
  );
  return read<T>(r, res);
}

export async function uploadList(file: File): Promise<Submitted> {
  const form = new FormData();
  form.append('file', file);
  return read<Submitted>('bulk', await send('bulk', { method: 'POST', headers: auth(), body: form }));
}

export async function downloadResults(id: string, filter: string, name: string) {
  const res = await send('results', { headers: auth() }, { id, filter, format: 'csv' });
  if (!res.ok) throw new ApiError('The download failed. Please try again.', res.status, 'export');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await res.blob());
  a.download = `${name.replace(/\.(csv|txt)$/i, '') || 'results'}-${filter || 'all'}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function downloadHistory(query: { kind: string; filter: string; q: string }) {
  const res = await send('history', { headers: auth() }, { ...query, format: 'csv' });
  if (!res.ok) throw new ApiError('The download failed. Please try again.', res.status, 'export');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await res.blob());
  a.download = 'saralmailer-history.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}
