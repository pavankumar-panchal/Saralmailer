import { site } from '@/config/site';
import { proofFrom } from '@/lib/proof';

export type Role = 'owner' | 'admin' | 'viewer';
export type Admin = { id: number; username: string; name: string | null; role: Role; two_step?: boolean };

export class ApiError extends Error {
  constructor(message: string, public status: number, public code: string) {
    super(message);
  }
}

const TOKEN_KEY = 'sm-admin-token';
export const LOGOUT_EVENT = 'sm-admin-logout';

/** Token lives in sessionStorage: closing the tab signs out. */
export const session = {
  get: () => {
    try {
      return sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t: string) => {
    try {
      sessionStorage.setItem(TOKEN_KEY, t);
    } catch {
      /* private mode */
    }
  },
  clear: () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

type Query = Record<string, string | number | boolean | undefined | null>;

function url(r: string, query: Query = {}) {
  const u = new URL(site.adminApiUrl, window.location.href);
  u.searchParams.set('r', r);
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, String(v));
  return u.toString();
}

/** Calls the admin API. Every non-GET request carries a JSON body (the server's firewall rejects empty ones). */
export async function api<T>(r: string, opts: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; query?: Query } = {}): Promise<T> {
  const method = opts.method ?? 'GET';
  const token = session.get();
  let res: Response;
  try {
    const body = r === 'login' ? { ...(opts.body as object), pow: await proofFrom(url('challenge')) } : opts.body;
    res = await fetch(url(r, opts.query), {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection.', 0, 'network');
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && r !== 'login') {
    session.clear();
    window.dispatchEvent(new Event(LOGOUT_EVENT));
  }
  if (!res.ok) throw new ApiError(data?.error?.message ?? `Request failed (${res.status}).`, res.status, data?.error?.code ?? 'error');
  return data as T;
}

/** Downloads a CSV export with the session token. */
export async function downloadCsv(r: string, query: Query, filename: string) {
  const res = await fetch(url(r, { ...query, format: 'csv' }), { headers: { Authorization: `Bearer ${session.get() ?? ''}` } });
  if (!res.ok) throw new ApiError('Export failed.', res.status, 'export');
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ───────────────────────── response types ───────────────────────── */

export type Num = number | string; // Postgres bigint/numeric arrive as strings

export type SiteCheck = {
  id: number;
  created_at: string;
  email: string;
  domain?: string | null;
  outcome: string;
  status: string | null;
  sub_status: string | null;
  confidence?: number | null;
  http_code?: number;
  error_code?: string | null;
  charged?: boolean;
  ms: number | null;
  ip: string;
  user_agent?: string | null;
  origin?: string | null;
};

export type Overview = {
  warnings?: string[];
  days: number;
  site: { checks: Num; visitors: Num; answered: Num; limit_hits: Num; blocked: Num; today: Num; visitors_today: Num; avg_ms: number | null };
  siteDaily: { day: string; checks: Num; visitors: Num; limit_hits: Num }[];
  statuses: { status: string; n: Num }[];
  domains: { domain: string; n: Num }[];
  api: { requests: Num; emails: Num; errors: Num; rate_limited: Num };
  apiToday: { requests: Num; emails: Num };
  apiDaily: { day: string; requests: Num; emails: Num; errors: Num; rate_limited: Num }[];
  clients: { active: Num; suspended: Num; keys: Num };
  topClients: { id: number; name: string; emails: Num; requests: Num }[];
  recent: SiteCheck[];
};

export type Limits = {
  rate_limit_per_min: number;
  daily_quota: number;
  max_emails_per_bulk: number;
  max_active_bulk: number;
  max_pending_single: number;
};

export type Client = Limits & {
  id: number;
  name: string;
  contact_email: string | null;
  notes?: string | null;
  status: 'active' | 'suspended' | 'removed';
  created_at: string;
  used_today: Num;
  plan: string | null;
  keys?: Num;
  last_used_at?: string | null;
  emails_30d?: Num;
  crm_user_id?: number | null;
};

export type ApiKey = { id: number; key_prefix: string; label: string | null; status: string; created_at: string; last_used_at: string | null; revoked_at: string | null };
export type Job = { public_id: string; kind: string; status: string; total: number; done: number; valid: number; invalid: number; created_at: string; completed_at: string | null };
export type Settings = { free_per_day: number; per_minute: number; paused: boolean; blocked_ips: string[]; configured: boolean };
export type AuditRow = { id: number; created_at: string; admin_name: string | null; action: string; target: string | null; detail: string | null; ip: string | null };
export type AdminRow = Admin & { status: 'active' | 'disabled'; created_at: string; last_login_at: string | null };
