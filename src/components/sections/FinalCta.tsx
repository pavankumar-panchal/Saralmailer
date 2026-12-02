import { ArrowRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { Reveal } from '../ui/Reveal';

export function FinalCta() {
  return (
    <section className="relative overflow-hidden py-20 lg:py-28">
      <div aria-hidden className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_60%_70%_at_50%_50%,black,transparent)]" />
      <div aria-hidden className="absolute left-1/2 top-1/2 h-[400px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-brand-soft blur-3xl opacity-80 dark:opacity-40" />

      <div className="section-shell relative">
        <Reveal>
          <div className="mx-auto max-w-3xl rounded-[2rem] border border-ink-200/70 dark:border-ink-700/70 bg-white/80 dark:bg-ink-900/80 backdrop-blur-xl px-8 py-14 text-center shadow-lift sm:px-14">
            <h2 className="text-3xl/[1.2] sm:text-4xl/[1.15] lg:text-[2.75rem]/[1.15] font-extrabold tracking-tight text-ink-900 dark:text-white">
              Start With a Clean Email List Today.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-500 dark:text-ink-400">
              Make every email count. Verify your contacts before launching your next campaign.
            </p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Button href="#pricing" size="lg" className="group">
                Start Free
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </Button>
              <Button href="#pricing" size="lg" variant="secondary">
                Explore Pricing
              </Button>
            </div>
            <p className="mt-6 text-xs text-ink-500 dark:text-ink-400">No credit card required. 100 free verifications every day.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
