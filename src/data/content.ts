import {
  Megaphone,
  Cloud,
  ShoppingCart,
  Database,
  Target,
  UserPlus,
  Workflow,
  Building2,
  type LucideIcon,
} from 'lucide-react';
import type { PlanId } from '@/lib/access';

export const comparisonPoints = [
  {
    title: 'Intelligent email validation',
    description: 'Six layered checks — syntax, domain, MX, SMTP, disposable and role-based — on every address.',
  },
  {
    title: 'Easy-to-use interface',
    description: 'Upload a list, watch results stream in, download a clean file. No training required.',
  },
  {
    title: 'Developer-friendly API',
    description: 'Predictable REST endpoints, clear JSON responses and copy-paste examples in four languages.',
  },
  {
    title: 'Bulk verification capabilities',
    description: 'Process entire lists in one job with progress tracking and per-address results.',
  },
  {
    title: 'Transparent usage tracking',
    description: 'See exactly how many verifications you have used — no surprise overages.',
  },
  {
    title: 'Secure data handling',
    description: 'Your lists are encrypted in transit and handled as confidential data.',
  },
  {
    title: 'Scalable verification infrastructure',
    description: 'From a single address to enterprise lists, the platform scales with your volume.',
  },
];

export type UseCase = {
  icon: LucideIcon;
  title: string;
  description: string;
  /** How this team uses SaralMailer, in three concrete steps. */
  uses: string[];
  /** Typical setup, shown as chips. */
  setup: string[];
  plan: PlanId;
};

export const useCases: UseCase[] = [
  {
    icon: Megaphone,
    title: 'Email Marketing Agencies',
    description: 'Keep every client list clean and every campaign out of the spam folder.',
    uses: ['Clean each client’s list before a campaign goes out', 'Remove typos, throwaway and shared inboxes in one pass', 'Show clients before-and-after list health'],
    setup: ['Bulk CSV', 'Results as CSV', 'Keys per client'],
    plan: 'professional',
  },
  {
    icon: Cloud,
    title: 'SaaS Companies',
    description: 'Block disposable signups and keep trial funnels full of real users.',
    uses: ['Check the address on the sign-up form, before the account exists', 'Turn away throwaway inboxes that farm free trials', 'Suggest the fix when someone types gmial.com'],
    setup: ['API at sign-up', 'did_you_mean', 'Disposable filter'],
    plan: 'starter',
  },
  {
    icon: ShoppingCart,
    title: 'E-commerce Businesses',
    description: 'Protect order confirmations and win-back flows from hard bounces.',
    uses: ['Catch mistyped addresses at checkout so receipts arrive', 'Clean old customer lists before win-back campaigns', 'Keep bounce rates low so promotions reach the inbox'],
    setup: ['API at checkout', 'Bulk CSV'],
    plan: 'starter',
  },
  {
    icon: Database,
    title: 'CRM Platforms',
    description: 'Sync only verified contacts into your CRM and keep data quality high.',
    uses: ['Verify contacts as they are created or imported', 'Re-check stale records with scheduled bulk jobs', 'Store status and reason code alongside each contact'],
    setup: ['API on create', 'Bulk jobs', 'sub_status field'],
    plan: 'professional',
  },
  {
    icon: Target,
    title: 'Sales Teams',
    description: 'Prioritize outreach on mailboxes that actually exist and respond.',
    uses: ['Check prospect lists before a sequence starts', 'Skip shared inboxes like info@ and sales@', 'Protect the sending domain your reps depend on'],
    setup: ['Bulk CSV', 'Role-based filter'],
    plan: 'starter',
  },
  {
    icon: UserPlus,
    title: 'Lead Generation Companies',
    description: 'Deliver leads with verified, deliverable email addresses every time.',
    uses: ['Verify every lead before it is delivered to a client', 'Attach status and confidence to each record', 'Run big batches as one bulk job and download CSV'],
    setup: ['Bulk jobs', 'Confidence score', 'CSV out'],
    plan: 'professional',
  },
  {
    icon: Workflow,
    title: 'Marketing Automation Platforms',
    description: 'Trigger flows only for addresses that pass verification.',
    uses: ['Start automations only when status is valid', 'Route risky addresses to a review step', 'Keep suppression lists current with do-not-mail results'],
    setup: ['API in workflows', 'Status routing'],
    plan: 'professional',
  },
  {
    icon: Building2,
    title: 'Enterprise Organizations',
    description: 'Standardize list hygiene across teams, regions and business units.',
    uses: ['One verification standard for every team and region', 'Separate API keys per team, each with its own limits', 'Volume pricing, invoicing and dedicated onboarding'],
    setup: ['Keys per team', 'Custom limits', 'Invoicing'],
    plan: 'enterprise',
  },
];

export type Faq = { question: string; answer: string };

export const faqs: Faq[] = [
  {
    question: 'How many free checks do I get?',
    answer:
      'Without an account you can run 3 live checks a day in the demo on this page — re-checking the same address is free and the samples replay without limits. A free account raises that to 100 checks a day, through the dashboard or the API.',
  },
  {
    question: 'How do I get an API key?',
    answer:
      'Choose “Get API key”, pick a plan and send the short request. We set up your account and API key with that plan’s limits, then you log in to copy the key. Keys can be revoked and replaced at any time.',
  },
  {
    question: 'What is email verification?',
    answer:
      'Email verification is the process of checking whether an email address is valid and able to receive mail. It reviews syntax, the domain’s DNS and mail-server records, and — where possible — whether the specific mailbox exists, all without sending an email to the recipient.',
  },
  {
    question: 'How does SaralMailer work?',
    answer:
      'You submit an address or upload a list, and SaralMailer runs it through layered checks: syntax rules, domain and MX-record validation, disposable and role-based detection, and SMTP-level mailbox checks. Each address receives a final status of valid, invalid, risky or unknown.',
  },
  {
    question: 'What is bulk email verification?',
    answer:
      'Bulk verification lets you upload an entire email list — typically as a CSV — and verify every address in one job. You get a full results file back with a status for each contact, so you can remove invalid and risky addresses before your next campaign.',
  },
  {
    question: 'How accurate is email verification?',
    answer:
      'Accuracy depends on the receiving mail server. Many providers confirm or reject addresses definitively, but some domains (catch-all servers) accept everything, so no verifier can promise 100% certainty. SaralMailer combines multiple checks and clearly flags uncertain results as “risky” or “unknown” instead of guessing.',
  },
  {
    question: 'What is a disposable email?',
    answer:
      'A disposable email is a temporary address from a throwaway-inbox service. These inboxes expire after minutes or hours, so they are useless for long-term communication — but they are commonly used to abuse free trials. SaralMailer detects and flags them.',
  },
  {
    question: 'What is a catch-all domain?',
    answer:
      'A catch-all domain is configured to accept mail for any address at that domain, even ones that don’t exist. Because the server never rejects invalid mailboxes, verification tools cannot always confirm whether a specific address is real — those results are marked risky or unknown.',
  },
  {
    question: 'Does SaralMailer provide an API?',
    answer:
      'Yes — a REST API (v1) for single checks, bulk lists and usage. Each account has its own API keys, sent as “Authorization: Bearer <key>”, and every answer carries rate-limit headers. The Developers section shows real requests and responses.',
  },
  {
    question: 'Can I integrate it with my CRM?',
    answer:
      'You can keep your CRM data clean by exporting verified lists as CSV and importing them back into your CRM or marketing platform. The API also lets you verify addresses at the point of entry — for example, when a contact is created.',
  },
  {
    question: 'How is my uploaded data protected?',
    answer:
      'Uploaded lists are treated as confidential data, encrypted in transit, and used only to perform the verification you requested. Data is handled under the platform’s privacy policy and is not sold or shared.',
  },
  {
    question: 'Can I upgrade my subscription?',
    answer:
      'Yes. Ask for a different plan through the access form or by email. Your account’s limits change as soon as the update is made, and your existing API keys keep working.',
  },
  {
    question: 'What happens when my credits expire?',
    answer:
      'Daily allowances — the free checks on this page and the Free plan — reset at midnight IST. Paid plan volumes reset at the start of each billing cycle, and unused checks do not roll over. You can move to a higher plan whenever you need more volume.',
  },
];
