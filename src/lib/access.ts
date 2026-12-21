import { ACCESS_HASH } from '@/config/site';

export type PlanId = 'free' | 'starter' | 'professional' | 'enterprise';
export const PLAN_IDS: PlanId[] = ['free', 'starter', 'professional', 'enterprise'];

/** Reads `#get-access` / `#get-access/<plan>`; null when the hash is something else. */
export function parseAccessHash(hash: string): { plan: PlanId } | null {
  if (!hash.startsWith(ACCESS_HASH)) return null;
  const plan = hash.slice(ACCESS_HASH.length + 1) as PlanId;
  return { plan: PLAN_IDS.includes(plan) ? plan : 'free' };
}
