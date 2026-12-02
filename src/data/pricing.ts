export type PricingPlan = {
  id: string;
  name: string;
  tagline: string;
  monthly: number | null; // null = custom pricing
  yearly: number | null;
  currency: string;
  features: string[];
  cta: string;
  highlighted?: boolean;
  badge?: string;
  note?: string;
};

/**
 * Central pricing configuration.
 * All paid prices and quotas below are illustrative design placeholders,
 * not confirmed official SaralMailer prices.
 */
export const pricingPlans: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Get Started',
    monthly: 0,
    yearly: 0,
    currency: '₹',
    cta: 'Start Free',
    features: [
      '100 email verifications daily',
      'Single email verification',
      'Basic bulk verification',
      'Disposable email detection',
      'Role-based detection',
      'Basic dashboard',
      'Community & email support',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For Individuals',
    monthly: 499,
    yearly: 4990,
    currency: '₹',
    cta: 'Choose Starter',
    note: 'Illustrative placeholder price',
    features: [
      '10,000 email verifications / month',
      'Everything in Free',
      'Bulk CSV upload',
      'Advanced email validation',
      'MX record checking',
      'Typo detection',
      'Verification history',
      'CSV export',
      'Real-time API (standard limits)',
      'Email support',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    tagline: 'For Growing Businesses',
    monthly: 1499,
    yearly: 14990,
    currency: '₹',
    cta: 'Choose Professional',
    highlighted: true,
    badge: 'Most Popular',
    note: 'Illustrative placeholder price',
    features: [
      '50,000 email verifications / month',
      'Everything in Starter',
      'Advanced verification reports',
      'Higher API rate limits',
      'Priority processing',
      'Multiple projects',
      'API usage analytics',
      'Webhooks',
      'Team collaboration',
      'Priority support',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'For Large Organizations',
    monthly: null,
    yearly: null,
    currency: '₹',
    cta: 'Contact Sales',
    features: [
      'Custom verification volume',
      'Everything in Professional',
      'Dedicated account manager',
      'Custom API limits',
      'Custom integrations',
      'Advanced security',
      'Team management',
      'Custom billing',
      'Enterprise onboarding',
    ],
  },
];

export const yearlyDiscountNote = 'Yearly billing shown as illustrative “2 months free” pricing.';
