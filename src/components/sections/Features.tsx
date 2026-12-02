import { features } from '@/data/content';
import { SectionHeading, LearnMore } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';

export function Features() {
  return (
    <section id="features" className="py-20 lg:py-28 bg-ink-50/70 dark:bg-ink-900/60 border-y border-ink-200/60 dark:border-ink-800/70">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="Features"
            title={<>Everything you need for a spotless list</>}
            description="Twelve focused capabilities that take an address from unknown to verified — one at a time or fifty thousand at once."
          />
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 0.08}>
              <div className="group relative h-full rounded-2xl border border-ink-200/80 dark:border-ink-700/80 bg-white dark:bg-ink-900 p-6 shadow-soft hover:shadow-lift hover:-translate-y-1 hover:border-brand-300 dark:hover:border-brand-700 transition-all duration-300">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-brand text-white shadow-glow group-hover:scale-110 transition-transform duration-300">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-ink-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500 dark:text-ink-400">{f.description}</p>
                <div className="mt-4">
                  <LearnMore />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
