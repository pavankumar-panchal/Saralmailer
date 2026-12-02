import { useCases } from '@/data/content';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';
import { SpotlightGrid, SpotlightCard } from '../fx/Spotlight';

export function UseCases() {
  return (
    <section id="use-cases" className="py-20 lg:py-28">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="Use cases"
            title="Made for every team that sends email"
            description="From single campaigns to enterprise programs, clean lists make every send count."
          />
        </Reveal>

        <SpotlightGrid className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {useCases.map((u, i) => (
            <Reveal key={u.title} delay={(i % 4) * 0.07}>
              <SpotlightCard className="group h-full rounded-2xl border border-ink-200/80 dark:border-ink-800 bg-white dark:bg-ink-900/80 p-6 shadow-soft hover:shadow-lift hover:-translate-y-1 transition-all duration-300">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 group-hover:bg-gradient-brand group-hover:text-white transition-all duration-300">
                  <u.icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-ink-900 dark:text-white">{u.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500 dark:text-ink-400">{u.description}</p>
              </SpotlightCard>
            </Reveal>
          ))}
        </SpotlightGrid>
      </div>
    </section>
  );
}
