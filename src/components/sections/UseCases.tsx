import { useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useCases } from '@/data/content';
import { pricingPlans } from '@/data/pricing';
import { salesHref, signupHref } from '@/config/site';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';

/** Pick a team, see how it uses SaralMailer and which plan fits. */
export function UseCases() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const u = useCases[active];
  const plan = pricingPlans.find((p) => p.id === u.plan) ?? pricingPlans[0];
  const planHref = plan.id === 'enterprise' ? salesHref() : signupHref(plan.id);

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (active + step + useCases.length) % useCases.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="use-cases" className="relative scroll-mt-16 overflow-hidden py-20 lg:py-28">
      <div aria-hidden className="absolute left-1/2 top-24 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-gradient-brand-soft blur-3xl" />
      <div className="section-shell relative">
        <Reveal>
          <SectionHeading
            eyebrow="Use cases"
            title="Made for every team that sends email"
            description="Pick your team to see how it puts verification to work — and which plan fits."
          />
        </Reveal>

        <Reveal delay={0.08}>
          <div className="mt-12 grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8">
            {/* team picker */}
            <div
              role="tablist"
              aria-label="Teams"
              aria-orientation="vertical"
              onKeyDown={onKey}
              className="scrollbar-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 lg:mx-0 lg:grid lg:grid-cols-1 lg:gap-1.5 lg:overflow-visible lg:px-0 lg:pb-0"
            >
              {useCases.map((c, i) => {
                const on = i === active;
                return (
                  <button
                    key={c.title}
                    ref={(el) => (tabs.current[i] = el)}
                    role="tab"
                    id={`uc-tab-${i}`}
                    aria-selected={on}
                    aria-controls="uc-panel"
                    tabIndex={on ? 0 : -1}
                    onClick={() => setActive(i)}
                    className={`group relative flex shrink-0 items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 lg:shrink ${
                      on ? '' : 'hover:bg-white/70 dark:hover:bg-ink-900/60'
                    }`}
                  >
                    {on && (
                      <motion.span
                        layoutId="uc-active"
                        className="absolute inset-0 rounded-2xl border border-brand-200 bg-white shadow-soft dark:border-brand-900 dark:bg-ink-900"
                        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                      />
                    )}
                    <span
                      className={`relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        on ? 'bg-gradient-brand text-white shadow-glow' : 'bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400'
                      }`}
                    >
                      <c.icon className="h-5 w-5" />
                    </span>
                    <span className="relative min-w-0">
                      <span className={`block whitespace-nowrap text-sm font-bold lg:whitespace-normal ${on ? 'text-ink-900 dark:text-white' : 'text-ink-700 dark:text-ink-300'}`}>{c.title}</span>
                      <span className="hidden truncate text-xs text-ink-500 dark:text-ink-400 lg:block">{c.description}</span>
                    </span>
                    <ArrowRight className={`relative ml-auto hidden h-4 w-4 shrink-0 transition lg:block ${on ? 'text-brand-500' : 'text-transparent'}`} />
                  </button>
                );
              })}
            </div>

            {/* detail panel */}
            <div
              id="uc-panel"
              role="tabpanel"
              aria-labelledby={`uc-tab-${active}`}
              className="relative overflow-hidden rounded-3xl border border-ink-200/80 bg-white p-6 shadow-lift dark:border-ink-800 dark:bg-ink-900 sm:p-8"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={u.title}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="relative flex h-full flex-col"
                >
                  <u.icon aria-hidden className="pointer-events-none absolute -bottom-10 -right-8 h-56 w-56 text-brand-500/[0.06] dark:text-accent-400/[0.07]" strokeWidth={1.2} />

                  <div className="flex items-start gap-4">
                    <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-brand text-white shadow-glow">
                      <u.icon className="h-7 w-7" />
                    </span>
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight text-ink-900 dark:text-white">{u.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-500 dark:text-ink-400">{u.description}</p>
                    </div>
                  </div>

                  <div className="mt-7 text-[11px] font-bold uppercase tracking-widest text-ink-500 dark:text-ink-400">How they use SaralMailer</div>
                  <ol className="relative mt-3 space-y-3">
                    <span aria-hidden className="absolute bottom-3 left-[13px] top-3 w-px bg-gradient-to-b from-brand-400 via-accent-400 to-cyan-400 opacity-50" />
                    {u.uses.map((x, i) => (
                      <motion.li
                        key={x}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.08 + i * 0.08 }}
                        className="relative flex items-start gap-3 text-sm text-ink-700 dark:text-ink-200"
                      >
                        <span className="relative z-10 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand-200 bg-white text-xs font-bold text-brand-600 dark:border-brand-800 dark:bg-ink-900 dark:text-brand-300">
                          {i + 1}
                        </span>
                        <span className="pt-1">{x}</span>
                      </motion.li>
                    ))}
                  </ol>

                  <div className="mt-6 flex flex-wrap gap-2">
                    {u.setup.map((t) => (
                      <span key={t} className="rounded-lg border border-ink-200 bg-ink-50 px-2.5 py-1 font-mono text-[11px] text-ink-600 dark:border-ink-700 dark:bg-ink-950/60 dark:text-ink-300">
                        {t}
                      </span>
                    ))}
                  </div>

                  <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-brand-200/70 bg-gradient-to-r from-brand-50 to-accent-50/70 p-4 dark:border-brand-900/70 dark:from-brand-950/50 dark:to-accent-950/40 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">
                        <Sparkles className="h-3.5 w-3.5" /> Suggested plan
                      </div>
                      <div className="mt-0.5 text-base font-bold text-ink-900 dark:text-white">
                        {plan.name}
                        <span className="ml-2 text-sm font-medium text-ink-500 dark:text-ink-400">
                          {plan.limits.checks} · {plan.limits.rpm}
                        </span>
                      </div>
                    </div>
                    <a
                      href={planHref}
                      className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:brightness-110"
                    >
                      {plan.id === 'enterprise' ? 'Talk to us' : `Get ${plan.name} access`}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </a>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
