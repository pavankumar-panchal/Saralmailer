import type { Limits } from './api';

/**
 * Plan presets for API clients. The API enforces a DAILY quota (no monthly counter yet), and a bulk upload
 * takes its whole size from today's quota at once — so bulk size never exceeds the daily quota here.
 * Every value stays editable per client.
 */
export const PLAN_PRESETS: { id: string; name: string; note: string; limits: Limits }[] = [
  { id: 'free', name: 'Free', note: '100 checks / day', limits: { rate_limit_per_min: 10, daily_quota: 100, max_emails_per_bulk: 100, max_active_bulk: 1, max_pending_single: 20 } },
  { id: 'starter', name: 'Starter', note: '1,000 / day', limits: { rate_limit_per_min: 60, daily_quota: 1000, max_emails_per_bulk: 1000, max_active_bulk: 1, max_pending_single: 50 } },
  { id: 'professional', name: 'Professional', note: '5,000 / day', limits: { rate_limit_per_min: 300, daily_quota: 5000, max_emails_per_bulk: 5000, max_active_bulk: 3, max_pending_single: 100 } },
  { id: 'enterprise', name: 'Enterprise', note: '50,000 / day', limits: { rate_limit_per_min: 600, daily_quota: 50000, max_emails_per_bulk: 50000, max_active_bulk: 5, max_pending_single: 500 } },
];

export const LIMIT_FIELDS: { key: keyof Limits; label: string; hint: string; max: number }[] = [
  { key: 'daily_quota', label: 'Daily quota', hint: 'Emails per day (single + bulk)', max: 100000000 },
  { key: 'rate_limit_per_min', label: 'Requests / minute', hint: 'API calls per minute', max: 100000 },
  { key: 'max_emails_per_bulk', label: 'Bulk job size', hint: 'Max emails in one upload', max: 500000 },
  { key: 'max_active_bulk', label: 'Bulk jobs at once', hint: 'Running at the same time', max: 100 },
  { key: 'max_pending_single', label: 'Pending single checks', hint: 'Waiting at the same time', max: 5000 },
];
