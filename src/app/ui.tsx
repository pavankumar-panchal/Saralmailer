/* The account area's own pieces, built from the website's look: aurora and grid, frosted cards with the pointer glow,
   gradient headlines. */
import { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { MailCheck } from 'lucide-react';
import { Aurora } from '@/components/fx/Aurora';
import { SpotlightCard, SpotlightGrid } from '@/components/fx/Spotlight';

export function Backdrop({ full = false }: { full?: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 overflow-hidden ${full ? 'bottom-0' : 'h-[560px]'}`}>
      <Aurora className="opacity-80 [mask-image:linear-gradient(to_bottom,black_30%,transparent)]" />
      <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_70%_70%_at_50%_20%,black,transparent)]" />
    </div>
  );
}

/** The logo: to the website for a visitor, to the dashboard for someone signed in (pass href). */
export function Brand({ href = import.meta.env.BASE_URL }: { href?: string }) {
  return (
    <a href={href} className="group inline-flex items-center gap-2.5">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 shadow-glow transition-transform group-hover:scale-105">
        <MailCheck className="h-5 w-5 text-white" strokeWidth={2.2} />
      </span>
      <span className="text-lg font-bold tracking-tight text-ink-900 dark:text-white">
        Saral<span className="text-gradient">Mailer</span>
      </span>
    </a>
  );
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <SpotlightGrid className="min-w-0">
      <SpotlightCard className={`glass-card rounded-3xl shadow-lift ${className}`}>{children}</SpotlightCard>
    </SpotlightGrid>
  );
}

export function PanelTitle({ icon: Icon, children, sub }: { icon: typeof MailCheck; children: ReactNode; sub?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 dark:bg-brand-950/70 dark:text-brand-300 dark:ring-brand-900">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <h2 className="text-base font-bold text-ink-900 dark:text-white">{children}</h2>
        {sub && <p className="mt-0.5 text-sm text-ink-500 dark:text-ink-400">{sub}</p>}
      </div>
    </div>
  );
}

/** A page's headline, set like the website's: a plain line and a flowing gradient one. */
export function Headline({ title, accent, sub }: { title: string; accent: string; sub: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto mb-8 max-w-2xl text-center">
      <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-ink-900 dark:text-white sm:text-4xl">
        <span className="block">{title}</span>
        <span className="block text-gradient-flow">{accent}</span>
      </h1>
      <p className="mt-3 text-sm text-ink-600 dark:text-ink-400 sm:text-base">{sub}</p>
    </motion.div>
  );
}
