import { Quote, Info } from 'lucide-react';
import { testimonials } from '@/data/content';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';
import { TiltCard } from '../fx/TiltCard';

export function Testimonials() {
  return (
    <section id="testimonials" className="py-20 lg:py-28 bg-ink-50/70 dark:bg-ink-900/60 border-y border-ink-200/60 dark:border-ink-800/70">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="Sample stories"
            title="What teams could achieve"
            description="The testimonials below are clearly marked sample content for design purposes — not verified customer feedback. Real stories will replace them as they become available."
          />
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.1} className="h-full">
              <TiltCard max={6} className="h-full">
              <figure className="relative flex h-full flex-col rounded-2xl border border-ink-200/80 dark:border-ink-700/80 bg-white dark:bg-ink-900 p-7 shadow-soft hover:shadow-lift transition-all duration-300">
                <Quote className="h-7 w-7 text-brand-300 dark:text-brand-700" />
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-ink-200/70 dark:border-ink-700/70 pt-5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-brand text-xs font-bold text-white">
                    {t.initials}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-ink-900 dark:text-white">{t.name}</div>
                    <div className="text-xs text-ink-500 dark:text-ink-400">{t.role}</div>
                  </div>
                </figcaption>
                <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-warning-50 dark:bg-warning-900/30 border border-warning-200 dark:border-warning-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning-700 dark:text-warning-400">
                  <Info className="h-3 w-3" /> Sample
                </span>
              </figure>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
