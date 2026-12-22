import { Reveal } from '../ui/Reveal';
import { VerificationPipeline } from './VerificationPipeline';
import { site } from '@/config/site';

/** Second screen: the live checker, right after the hero. */
export function LiveDemo() {
  return (
    <section id="demo" aria-labelledby="demo-heading" className="relative scroll-mt-16 overflow-x-clip pb-20 pt-10 lg:pb-24">
      <div className="section-shell">
        <Reveal>
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-brand-700 dark:border-brand-900 dark:bg-brand-950/60 dark:text-brand-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success-500" /> Live demo
            </span>
            <h2 id="demo-heading" className="mt-4 text-3xl/[1.2] font-bold tracking-[-0.03em] text-ink-900 dark:text-white sm:text-4xl/[1.15]">
              Check any address — <span className="text-gradient-flow">live</span>
            </h2>
            <p className="mt-3 text-sm text-ink-500 dark:text-ink-400 sm:text-base">
              Real answers from the SaralMailer engine. {site.freeChecksPerDay} free checks a day; the samples replay without using them.
            </p>
          </div>
        </Reveal>
        <Reveal delay={0.08} className="relative">
          <div aria-hidden className="absolute -inset-x-6 -inset-y-8 rounded-[2.5rem] bg-gradient-brand-soft blur-2xl" />
          <VerificationPipeline />
        </Reveal>
      </div>
    </section>
  );
}
