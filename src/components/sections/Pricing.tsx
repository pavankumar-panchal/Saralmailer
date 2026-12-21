import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles, Info, Zap, Gauge, KeyRound, Layers } from 'lucide-react';
import { pricingNote, pricingPlans, yearlyDiscountNote } from '@/data/pricing';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';
import { salesHref, signupHref, site } from '@/config/site';

function priceLabel(plan: (typeof pricingPlans)[number], yearly: boolean) {
  if (plan.monthly === null) return { amount: 'Custom', suffix: '' };
  const amount = yearly ? plan.yearly! : plan.monthly;
  const suffix = plan.monthly === 0 ? '/month' : yearly ? '/year' : '/month';
  return { amount: `${plan.currency}${amount.toLocaleString('en-IN')}`, suffix };
}

export function Pricing() {
  const [yearly, setYearly] = useState(false);

  return (
    <section id="pricing" className="py-20 lg:py-28">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="Pricing"
            title="Simple plans that scale with your list"
            description={`Every plan is an API account with its own keys and limits. Start with ${site.freeAccountDaily} free checks a day and move up when your volume grows.`}
          />
        </Reveal>

        {/* billing toggle */}
        <Reveal delay={0.08}>
          <div className="mt-8 flex flex-col items-center gap-2">
            <div className="inline-flex items-center rounded-full border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-900 p-1 shadow-soft">
              {(['Monthly', 'Yearly'] as const).map((opt) => {
                const active = (opt === 'Yearly') === yearly;
                return (
                  <button
                    key={opt}
                    onClick={() => setYearly(opt === 'Yearly')}
                    aria-pressed={active}
                    className="relative rounded-full px-5 py-2 text-sm font-semibold transition-colors"
                  >
                    {active && (
                      <motion.span
                        layoutId="billing-pill"
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-600 to-accent-600"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    )}
                    <span className={`relative z-10 ${active ? 'text-white' : 'text-ink-600 dark:text-ink-300'}`}>{opt}</span>
                  </button>
                );
              })}
            </div>
            {yearly && (
              <p className="inline-flex items-center gap-1.5 text-xs text-ink-500 dark:text-ink-400">
                <Info className="h-3 w-3" /> {yearlyDiscountNote}
              </p>
            )}
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {pricingPlans.map((plan, i) => {
            const { amount, suffix } = priceLabel(plan, yearly);
            return (
              <Reveal key={plan.id} delay={i * 0.08} className="h-full">
                <div
                  className={`relative flex h-full flex-col rounded-3xl p-6 transition-all duration-300 ${
                    plan.highlighted
                      ? 'border-beam border border-brand-500/30 bg-white dark:bg-ink-900 shadow-glow xl:-translate-y-3'
                      : 'border border-ink-200/80 dark:border-ink-700/80 bg-white dark:bg-ink-900 shadow-soft hover:shadow-lift hover:-translate-y-1'
                  }`}
                >
                  {plan.badge && (
                    <span className="absolute -top-3.5 left-1/2 z-10 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand-600 to-accent-600 px-4 py-1 text-xs font-bold text-white shadow-glow">
                      <Sparkles className="h-3 w-3" />
                      {plan.badge}
                    </span>
                  )}

                  <h3 className="text-sm font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">{plan.name}</h3>
                  <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{plan.tagline}</p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <motion.span
                      key={amount}
                      initial={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      transition={{ duration: 0.35 }}
                      className="text-4xl font-extrabold tracking-tight tabular-nums text-ink-900 dark:text-white"
                    >
                      {amount}
                    </motion.span>
                    {suffix && <span className="text-sm text-ink-500 dark:text-ink-400">{suffix}</span>}
                  </div>

                  <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-200/80 dark:border-ink-700/80 bg-ink-200/80 dark:bg-ink-700/80">
                    {(
                      [
                        [Zap, 'Checks', plan.limits.checks],
                        [Gauge, 'Requests', plan.limits.rpm],
                        [KeyRound, 'API keys', plan.limits.keys],
                        [Layers, 'Bulk job', plan.limits.bulk],
                      ] as const
                    ).map(([Icon, k, v]) => (
                      <div key={k} className="bg-ink-50/80 dark:bg-ink-950/60 px-3 py-2.5">
                        <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">
                          <Icon className="h-3 w-3" /> {k}
                        </dt>
                        <dd className="mt-0.5 text-sm font-bold tabular-nums text-ink-900 dark:text-white">{v}</dd>
                      </div>
                    ))}
                  </dl>

                  <ul className="mt-6 flex-1 space-y-2.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm text-ink-600 dark:text-ink-300">
                        <span className={`mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full ${plan.highlighted ? 'bg-brand-100 dark:bg-brand-900' : 'bg-success-100 dark:bg-success-900/50'}`}>
                          <Check className={`h-3 w-3 ${plan.highlighted ? 'text-brand-600 dark:text-brand-400' : 'text-success-600 dark:text-success-400'}`} strokeWidth={3} />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>

                  <a
                    href={plan.monthly === null ? salesHref() : signupHref(plan.id)}
                    className={`mt-8 block w-full rounded-xl px-5 py-3 text-center text-sm font-semibold transition-all active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink-900 ${
                      plan.highlighted
                        ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-glow hover:brightness-110'
                        : 'border border-ink-200 dark:border-ink-700 text-ink-800 dark:text-ink-100 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400'
                    }`}
                  >
                    {plan.cta}
                  </a>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.1}>
          <p className="mt-10 text-center text-xs text-ink-500 dark:text-ink-400">
            Not ready to sign up? Run {site.freeChecksPerDay} live checks a day in the{' '}
            <a href="#demo" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">demo above</a> — no account needed.
            <span className="mt-1 block">{pricingNote}</span>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
