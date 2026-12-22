import { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Braces,
  Check,
  Code2,
  CopyX,
  FileSpreadsheet,
  Files,
  Globe,
  MailCheck,
  Server,
  ShieldCheck,
  SpellCheck,
  Trash2,
  UserX,
  type LucideIcon,
} from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';
import { SpotlightGrid, SpotlightCard } from '../fx/Spotlight';

/* ───────────────────────── shared tile chrome ───────────────────────── */

function Tile({ icon: Icon, eyebrow, title, text, className = '', children, link }: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  text: string;
  className?: string;
  children?: ReactNode;
  link?: { href: string; label: string };
}) {
  return (
    <SpotlightCard
      className={`group flex h-full flex-col overflow-hidden rounded-3xl border border-ink-200/80 dark:border-ink-800 bg-white dark:bg-ink-900/80 p-6 shadow-soft transition-shadow duration-300 hover:shadow-lift sm:p-7 ${className}`}
    >
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-brand text-white shadow-glow transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
          <Icon className="h-3.5 w-3.5" />
        </span>
        {eyebrow}
      </div>
      <h3 className="mt-4 text-xl font-bold tracking-tight text-ink-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-500 dark:text-ink-400">{text}</p>
      {children && <div className="mt-6 flex flex-1 flex-col justify-end">{children}</div>}
      {link && (
        <a href={link.href} className="mt-5 inline-flex items-center gap-1 self-start text-sm font-semibold text-brand-600 transition-all hover:gap-2 dark:text-brand-400">
          {link.label} <ArrowRight className="h-3.5 w-3.5" />
        </a>
      )}
    </SpotlightCard>
  );
}

/* ───────────────────────── tile visuals ───────────────────────── */

const LAYERS: { icon: LucideIcon; label: string }[] = [
  { icon: Braces, label: 'Syntax' },
  { icon: Globe, label: 'Domain' },
  { icon: Server, label: 'MX' },
  { icon: ShieldCheck, label: 'SMTP' },
  { icon: Trash2, label: 'Disposable' },
  { icon: UserX, label: 'Role' },
];

/** Six layers lighting up in order, ending in a verdict. */
function LayersVisual() {
  return (
    <div className="rounded-2xl border border-ink-200/80 dark:border-ink-800 bg-ink-50/70 dark:bg-ink-950/50 p-4 sm:p-5">
      <div className="relative grid grid-cols-6 gap-1">
        <div aria-hidden className="absolute left-[8.33%] right-[8.33%] top-5 h-0.5 -translate-y-1/2 rounded-full bg-ink-200 dark:bg-ink-800">
          <motion.div
            className="h-full origin-left rounded-full bg-gradient-to-r from-brand-500 via-accent-500 to-cyan-400"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 1.4, ease: 'easeInOut' }}
          />
        </div>
        {LAYERS.map((l, i) => (
          <div key={l.label} className="relative flex flex-col items-center gap-2">
            <motion.span
              initial={{ scale: 0.6, opacity: 0.4 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ delay: 0.15 + i * 0.22, type: 'spring', stiffness: 320, damping: 18 }}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-success-300 bg-white text-success-600 dark:border-success-700/70 dark:bg-ink-900 dark:text-success-400"
            >
              <l.icon className="h-4 w-4" />
              <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-success-500 text-white dark:border-ink-900">
                <Check className="h-2 w-2" strokeWidth={4} />
              </span>
            </motion.span>
            <span className="text-[10px] font-semibold text-ink-600 dark:text-ink-300 sm:text-xs">{l.label}</span>
          </div>
        ))}
      </div>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ delay: 1.6 }}
        className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-200/80 bg-white px-3.5 py-2.5 dark:border-ink-800 dark:bg-ink-900"
      >
        <span className="font-mono text-xs text-ink-700 dark:text-ink-200">priya@gmail.com</span>
        <span className="inline-flex items-center gap-2 text-xs">
          <span className="text-ink-500 dark:text-ink-400">confidence 95%</span>
          <span className="rounded-full bg-success-50 px-2.5 py-0.5 font-bold text-success-700 dark:bg-success-900/40 dark:text-success-300">Valid</span>
        </span>
      </motion.div>
    </div>
  );
}

function ApiVisual() {
  return (
    <div className="rounded-2xl border border-ink-800 bg-ink-950 p-4 font-mono text-[11.5px] leading-relaxed shadow-inner">
      <div>
        <span className="text-emerald-300">POST</span> <span className="text-ink-300">/v1/validate</span>
      </div>
      <div className="text-ink-400">
        {'{ '}
        <span className="text-sky-300">"email"</span>: <span className="text-emerald-300">"priya@gmail.com"</span>
        {' }'}
      </div>
      <div className="my-2 h-px bg-ink-800" />
      <div>
        <span className="text-success-400">200</span> <span className="text-ink-500">· 1.4 s</span>
      </div>
      <div className="text-ink-400">
        {'{ '}
        <span className="text-sky-300">"status"</span>: <span className="text-emerald-300">"valid"</span>,
      </div>
      <div className="pl-3 text-ink-400">
        <span className="text-sky-300">"confidence"</span>: <span className="text-amber-300">95</span>
        {' }'}
      </div>
    </div>
  );
}

const ROWS: { email: string; status: string; cls: string }[] = [
  { email: 'asha.k@company.in', status: 'Valid', cls: 'bg-success-500' },
  { email: 'ravi@gmial.com', status: 'Risky', cls: 'bg-warning-500' },
  { email: 'old.lead@closed.co', status: 'Invalid', cls: 'bg-danger-500' },
  { email: 'temp@mailinator.com', status: 'Do not mail', cls: 'bg-fuchsia-500' },
];

function BulkVisual() {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-200/80 dark:border-ink-800 bg-ink-50/70 dark:bg-ink-950/50">
      <div className="flex items-center justify-between border-b border-ink-200/80 px-3.5 py-2 text-[11px] dark:border-ink-800">
        <span className="inline-flex items-center gap-1.5 font-semibold text-ink-700 dark:text-ink-200">
          <FileSpreadsheet className="h-3.5 w-3.5 text-success-500" /> contacts.csv
        </span>
        <span className="text-ink-500 dark:text-ink-400">sample</span>
      </div>
      <ul className="divide-y divide-ink-200/70 dark:divide-ink-800">
        {ROWS.map((r, i) => (
          <motion.li
            key={r.email}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: 0.2 + i * 0.15 }}
            className="flex items-center justify-between gap-2 px-3.5 py-2"
          >
            <span className="truncate font-mono text-[11px] text-ink-600 dark:text-ink-300">{r.email}</span>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-ink-800 dark:text-ink-100">
              <span className={`h-1.5 w-1.5 rounded-full ${r.cls}`} /> {r.status}
            </span>
          </motion.li>
        ))}
      </ul>
      <div className="px-3.5 pb-3 pt-1">
        <div className="h-1.5 overflow-hidden rounded-full bg-ink-200 dark:bg-ink-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500"
            initial={{ width: '8%' }}
            whileInView={{ width: '100%' }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 1.6, ease: 'easeOut', delay: 0.3 }}
          />
        </div>
      </div>
    </div>
  );
}

const CATCHES: { icon: LucideIcon; label: string; from: string; to: string; tone: string }[] = [
  { icon: SpellCheck, label: 'Typo', from: 'ravi@gmial.com', to: 'did you mean gmail.com?', tone: 'text-warning-600 dark:text-warning-400 bg-warning-50 dark:bg-warning-900/30' },
  { icon: Trash2, label: 'Disposable', from: 'temp@mailinator.com', to: 'do not mail', tone: 'text-fuchsia-600 dark:text-fuchsia-400 bg-fuchsia-50 dark:bg-fuchsia-900/30' },
  { icon: UserX, label: 'Role-based', from: 'info@company.in', to: 'shared inbox', tone: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-900/30' },
];

function CatchVisual() {
  return (
    <div className="grid gap-2.5 sm:grid-cols-3">
      {CATCHES.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ delay: 0.15 + i * 0.12 }}
          className="rounded-2xl border border-ink-200/80 dark:border-ink-800 bg-ink-50/70 dark:bg-ink-950/50 p-3.5"
        >
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${c.tone}`}>
            <c.icon className="h-3 w-3" /> {c.label}
          </span>
          <div className="mt-2.5 truncate font-mono text-xs text-ink-500 line-through decoration-danger-400/70 dark:text-ink-400">{c.from}</div>
          <div className="mt-0.5 text-xs font-semibold text-ink-800 dark:text-ink-100">→ {c.to}</div>
        </motion.div>
      ))}
    </div>
  );
}

const SMALL: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Globe, title: 'Domain validation', text: 'DNS and mail readiness for every domain.' },
  { icon: Server, title: 'MX records', text: 'Confirms real mail servers exist.' },
  { icon: MailCheck, title: 'SMTP mailbox check', text: 'Asks the server if the mailbox exists.' },
  { icon: CopyX, title: 'Duplicate removal', text: 'Each address counted and checked once.' },
  { icon: Files, title: 'CSV in, CSV out', text: 'Upload a list, download clean results.' },
  { icon: BarChart3, title: 'Usage & analytics', text: 'Daily use, limits and 30-day history.' },
];

/* ───────────────────────── section ───────────────────────── */

export function Features() {
  return (
    <section id="features" className="scroll-mt-16 border-y border-ink-200/60 bg-ink-50/70 py-20 dark:border-ink-800/70 dark:bg-ink-900/60 lg:py-28">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="Features"
            title="Everything you need for a spotless list"
            description="Twelve focused capabilities that take an address from unknown to verified — one at a time or a hundred thousand at once."
          />
        </Reveal>

        <SpotlightGrid className="mt-14 grid gap-5 lg:grid-cols-6">
          <Reveal className="h-full lg:col-span-4">
            <Tile
              icon={ShieldCheck}
              eyebrow="Real-time checks"
              title="Every layer, every address"
              text="Syntax, domain, mail servers and the mailbox itself — then disposable and role checks. The first hard failure stops the run."
              link={{ href: '#demo', label: 'Try it live' }}
            >
              <LayersVisual />
            </Tile>
          </Reveal>
          <Reveal delay={0.08} className="h-full lg:col-span-2">
            <Tile icon={Code2} eyebrow="Validation API" title="One call, a clear answer" text="Plug checks into sign-up forms and apps with a clean REST API." link={{ href: '#developers', label: 'See the API' }}>
              <ApiVisual />
            </Tile>
          </Reveal>
          <Reveal className="h-full lg:col-span-2">
            <Tile icon={Files} eyebrow="Bulk lists" title="A whole list in one job" text="Upload CSV, TXT or JSON, follow one job, download clean results." link={{ href: '#how-it-works', label: 'How it works' }}>
              <BulkVisual />
            </Tile>
          </Reveal>
          <Reveal delay={0.08} className="h-full lg:col-span-4">
            <Tile
              icon={SpellCheck}
              eyebrow="Smart detection"
              title="Stops bad addresses before they cost you"
              text="Typos get a suggested fix, throwaway inboxes are flagged, and shared inboxes like info@ are called out — so you decide, not your bounce rate."
              link={{ href: '#results-guide', label: 'What each result means' }}
            >
              <CatchVisual />
            </Tile>
          </Reveal>
        </SpotlightGrid>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {SMALL.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.05} className="h-full">
              <div className="group flex h-full items-start gap-3 rounded-2xl border border-ink-200/80 dark:border-ink-800 bg-white/80 dark:bg-ink-900/60 p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft dark:hover:border-ink-600 lg:flex-col lg:gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-gradient-brand group-hover:text-white dark:bg-brand-950/60 dark:text-brand-400">
                  <f.icon className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-ink-900 dark:text-white">{f.title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-500 dark:text-ink-400">{f.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
