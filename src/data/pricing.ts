import type { PlanId } from '@/lib/access';

export type PlanLimits = {
  /** Verification volume, e.g. "100 / day". */
  checks: string;
  /** API requests per minute. */
  rpm: string;
  /** API keys on the account. */
  keys: string;
  /** Largest bulk job. */
  bulk: string;
};

export type PricingPlan = {
  id: PlanId;
  name: string;
  tagline: string;
  monthly: number | null; // null = custom pricing
  yearly: number | null;
  currency: string;
  limits: PlanLimits;
  features: string[];
  cta: string;
  highlighted?: boolean;
  badge?: string;
};

/**
 * Central pricing configuration.
 * Limits map 1:1 to what an admin sets on an API account (Reports → API): daily/monthly quota,
 * requests per minute, number of keys and bulk job size. Paid prices are indicative until confirmed.
 */
export const pricingPlans: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Try the API on real addresses',
    monthly: 0,
    yearly: 0,
    currency: '₹',
    cta: 'Get free account',
    limits: { checks: '100 / day', rpm: '10 / min', keys: '1', bulk: '100' },
    features: [
      'Single checks in the dashboard and API',
      'Syntax, domain, MX and SMTP checks',
      'Typo suggestions (“did you mean”)',
      'Disposable and role-based detection',
      'Email support',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For individuals and small lists',
    monthly: 499,
    yearly: 4990,
    currency: '₹',
    cta: 'Choose Starter',
    limits: { checks: '10,000 / mo', rpm: '60 / min', keys: '3', bulk: '25,000' },
    features: [
      'Everything in Free',
      'Bulk lists — CSV, TXT or JSON',
      'Results as CSV or paged JSON',
      'Usage endpoint and rate-limit headers',
      'Verification history',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    tagline: 'For growing teams and products',
    monthly: 1499,
    yearly: 14990,
    currency: '₹',
    cta: 'Choose Professional',
    highlighted: true,
    badge: 'Most Popular',
    limits: { checks: '50,000 / mo', rpm: '300 / min', keys: '10', bulk: '100,000' },
    features: [
      'Everything in Starter',
      'Up to 3 bulk jobs running at once',
      '30-day usage history per account',
      'Priority support',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'For high volume and custom terms',
    monthly: null,
    yearly: null,
    currency: '₹',
    cta: 'Talk to us',
    limits: { checks: 'Custom', rpm: 'Custom', keys: 'Custom', bulk: '500,000' },
    features: [
      'Everything in Professional',
      'Volume pricing and invoicing',
      'Dedicated onboarding',
      'Custom limits per key',
      'Named account contact',
    ],
  },
];

export const yearlyDiscountNote = 'Yearly billing: pay for 10 months, get 12.';
export const pricingNote = 'Paid prices are indicative and confirmed when your account is activated. All prices exclude GST.';
