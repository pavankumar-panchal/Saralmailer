import { CheckCircle2 } from 'lucide-react';
import { comparisonPoints } from '@/data/content';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';

export function WhyChoose() {
  return (
    <section id="why" className="py-20 lg:py-28 bg-ink-50/70 dark:bg-ink-900/60 border-y border-ink-200/60 dark:border-ink-800/70">
      <div className="section-shell">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <div className="lg:pr-8">
              <SectionHeading
                align="left"
                eyebrow="Why SaralMailer"
                title={<>Built for teams that live by their deliverability</>}
                description="Every part of the platform is designed around one goal: making sure your emails reach real people."
              />
              <div className="mt-8 overflow-hidden rounded-2xl border border-ink-200/80 dark:border-ink-700/80 shadow-soft">
                <div className="grid grid-cols-[1fr_auto] gap-2 bg-ink-100/80 dark:bg-ink-800/60 px-5 py-3 text-xs font-bold uppercase tracking-wide text-ink-500 dark:text-ink-400">
                  <span>What you get</span>
                  <span>SaralMailer</span>
                </div>
                {comparisonPoints.map((p, i) => (
                  <div
                    key={p.title}
                    className={`grid grid-cols-[1fr_auto] items-center gap-2 px-5 py-3.5 ${
                      i % 2 === 0 ? 'bg-white dark:bg-ink-900' : 'bg-ink-50/60 dark:bg-ink-950/40'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-ink-800 dark:text-ink-100">{p.title}</div>
                      <div className="text-xs text-ink-500 dark:text-ink-400 mt-0.5">{p.description}</div>
                    </div>
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-success-500" />
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-ink-500 dark:text-ink-400">
                Platform capabilities described above; no unsupported accuracy, uptime or speed guarantees are implied.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="relative">
              <div aria-hidden className="absolute -inset-4 rounded-[2rem] bg-gradient-brand-soft blur-2xl" />
              <div className="relative rounded-3xl border border-ink-200/80 dark:border-ink-700/80 bg-white dark:bg-ink-900 p-8 shadow-lift">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { stat: '4', label: 'layered checks per address' },
                    { stat: '4', label: 'clear status labels — no guesswork' },
                    { stat: '1', label: 'clean CSV out of every job' },
                    { stat: '0', label: 'credit card needed to start' },
                  ].map((s) => (
                    <div key={s.label} className="rounded-2xl bg-ink-50 dark:bg-ink-950/60 p-5">
                      <div className="text-3xl font-extrabold text-gradient">{s.stat}</div>
                      <div className="mt-1 text-xs leading-snug text-ink-500 dark:text-ink-400">{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
