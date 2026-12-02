import {
  MailCheck,
  Files,
  Code2,
  Trash2,
  UserX,
  Server,
  ShieldCheck,
  Globe,
  SpellCheck,
  CopyX,
  FileSpreadsheet,
  BarChart3,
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

export type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
  /** On-page section that shows this capability ("Learn more" target). */
  href: string;
};

export const features: Feature[] = [
  {
    icon: MailCheck,
    title: 'Single Email Verification',
    description: 'Check any address in real time for syntax, domain and mailbox health before you hit send.',
    href: '#demo',
  },
  {
    icon: Files,
    title: 'Bulk Email Verification',
    description: 'Upload an entire list and let the engine process thousands of addresses in one pass.',
    href: '#how-it-works',
  },
  {
    icon: Code2,
    title: 'Real-Time Validation API',
    description: 'Plug verification straight into your signup forms and apps with a clean REST API.',
    href: '#developers',
  },
  {
    icon: Trash2,
    title: 'Disposable Email Detection',
    description: 'Spot temporary, throwaway inboxes created to abuse free trials and signups.',
    href: '#demo',
  },
  {
    icon: UserX,
    title: 'Role-Based Email Detection',
    description: 'Flag generic addresses like info@ or support@ that rarely belong to a real person.',
    href: '#demo',
  },
  {
    icon: Server,
    title: 'MX Record Validation',
    description: 'Confirm the receiving domain actually publishes mail servers before sending.',
    href: '#demo',
  },
  {
    icon: ShieldCheck,
    title: 'SMTP Verification',
    description: 'Handshake with the mail server to check whether a mailbox genuinely exists.',
    href: '#demo',
  },
  {
    icon: Globe,
    title: 'Domain Validation',
    description: 'Verify domain registration, DNS health and mail readiness for every address.',
    href: '#demo',
  },
  {
    icon: SpellCheck,
    title: 'Typo Detection',
    description: 'Catch gnail.com-style mistakes and suggest the corrected address automatically.',
    href: '#demo',
  },
  {
    icon: CopyX,
    title: 'Duplicate Email Removal',
    description: 'De-duplicate your lists so every contact is counted — and mailed — only once.',
    href: '#how-it-works',
  },
  {
    icon: FileSpreadsheet,
    title: 'CSV Import and Export',
    description: 'Bring lists in and results out in clean CSV files that work with your stack.',
    href: '#how-it-works',
  },
  {
    icon: BarChart3,
    title: 'Verification Analytics',
    description: 'Track list health, bounce risk and verification trends from one dashboard.',
    href: '#dashboard',
  },
];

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
    description: 'Predictable REST endpoints, clear JSON responses and thorough documentation.',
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
};

export const useCases: UseCase[] = [
  {
    icon: Megaphone,
    title: 'Email Marketing Agencies',
    description: 'Keep every client list clean and every campaign out of the spam folder.',
  },
  {
    icon: Cloud,
    title: 'SaaS Companies',
    description: 'Block disposable signups and keep trial funnels full of real users.',
  },
  {
    icon: ShoppingCart,
    title: 'E-commerce Businesses',
    description: 'Protect order confirmations and win-back flows from hard bounces.',
  },
  {
    icon: Database,
    title: 'CRM Platforms',
    description: 'Sync only verified contacts into your CRM and keep data quality high.',
  },
  {
    icon: Target,
    title: 'Sales Teams',
    description: 'Prioritize outreach on mailboxes that actually exist and respond.',
  },
  {
    icon: UserPlus,
    title: 'Lead Generation Companies',
    description: 'Deliver leads with verified, deliverable email addresses every time.',
  },
  {
    icon: Workflow,
    title: 'Marketing Automation Platforms',
    description: 'Trigger flows only for addresses that pass verification.',
  },
  {
    icon: Building2,
    title: 'Enterprise Organizations',
    description: 'Standardize list hygiene across teams, regions and business units.',
  },
];

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  initials: string;
};

/** Sample testimonials — clearly marked placeholder content, not real customers. */
export const testimonials: Testimonial[] = [
  {
    quote:
      'We cleaned 40,000 contacts before our re-launch campaign and our bounce rate dropped dramatically. The bulk flow took minutes, not days.',
    name: 'Sample Customer A',
    role: 'Marketing Lead, Sample Agency',
    initials: 'SA',
  },
  {
    quote:
      'The API was exactly what we needed — one endpoint, clear JSON, and our signup form started filtering disposable domains the same day.',
    name: 'Sample Customer B',
    role: 'CTO, Sample SaaS Startup',
    initials: 'SB',
  },
  {
    quote:
      'Being able to show clients a before/after list-health report has become part of every proposal we send. The analytics view sells itself.',
    name: 'Sample Customer C',
    role: 'Founder, Sample Growth Studio',
    initials: 'SC',
  },
];

export type Faq = { question: string; answer: string };

export const faqs: Faq[] = [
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
      'Yes. The platform exposes a REST API for real-time, single-address verification, with API-key management and usage analytics in the dashboard. See the Developers section for an example request and response.',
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
      'Yes. You can move between plans at any time from the billing page. Upgrades take effect immediately, and usage tracking updates to reflect your new quota.',
  },
  {
    question: 'What happens when my credits expire?',
    answer:
      'On the Free plan your daily verification allowance resets each day. On paid plans, monthly credits reset at the start of each billing cycle; unused credits from a cycle do not roll over. You can upgrade or purchase a higher tier whenever you need more volume.',
  },
];
