import { ArrowRight, Check, KeyRound, Layers, MousePointerClick } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';
import { JourneyLine, QuotaRing } from '../svg/Art';
import { signupHref, site } from '@/config/site';
import { LIVE_VALIDATION, useFreeQuota } from '@/lib/validateApi';

/** Visitor → free account → paid plan: what each step unlocks and how to take it. */
export function AccessTiers() {
  const q = useFreeQuota();

  const tiers = [
    {
      step: '01',
      name: 'Try it now',
      headline: `${site.freeChecksPerDay} live checks / day`,
      sub: 'No sign-up, right on this page',
      art: <QuotaRing limit={q.limit} remaining={LIVE_VALIDATION ? q.remaining : q.limit} size={56} />,
      points: ['Real results from the live engine', 'Samples replay without limits', 'Re-checking an address is free'],
      cta: { label: 'Run a live check', href: '#demo' },
      tag: LIVE_VALIDATION ? `${q.remaining} left today` : null,
    },
    {
      step: '02',
      name: 'Free account',
      headline: `${site.freeAccountDaily} checks / day`,
      sub: 'Your own API key and dashboard',
      art: (
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-brand text-white shadow-glow">
          <KeyRound className="h-7 w-7" />
        </span>
      ),
      points: ['Personal API key — revoke any time', 'Single checks in the dashboard', 'Usage and limits at /usage'],
      cta: { label: 'Get free account', href: signupHref('free') },
      featured: true,
    },
    {
      step: '03',
      name: 'Paid plans',
      headline: 'From 10,000 / month',
      sub: 'Limits sized to your volume',
      art: (
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500 to-cyan-400 text-white">
          <Layers className="h-7 w-7" />
        </span>
      ),
      points: ['Bulk lists up to 100,000 a job', 'More keys, higher request rates', 'Custom limits on Enterprise'],
      cta: { label: 'Compare plans', href: '#pricing' },
    },
  ];

  return (
    <section id="access" className="relative scroll-mt-16 overflow-hidden bg-ink-50/70 dark:bg-ink-950 py-20 lg:py-28">
      <div aria-hidden className="absolute inset-0 bg-grid opacity-70 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,black,transparent)]" />
      <div className="section-shell relative">
        <Reveal>
          <SectionHeading
            eyebrow="Access"
            title="From first check to your own API key"
            description="Start on this page, keep going with a free account, and upgrade only when your volume needs it."
          />
        </Reveal>

        <div className="relative mt-14">
          <JourneyLine className="pointer-events-none absolute inset-x-[12%] top-6 hidden h-16 w-[76%] lg:block" />
          <div className="relative grid gap-6 lg:grid-cols-3">
            {tiers.map((t, i) => (
              <Reveal key={t.step} delay={i * 0.1} className="h-full">
                <article
                  className={`relative flex h-full flex-col rounded-3xl p-6 transition duration-300 hover:-translate-y-1 ${
                    t.featured
                      ? 'border-beam border border-brand-500/30 bg-white dark:bg-ink-900 shadow-glow'
                      : 'border border-ink-200/80 dark:border-ink-800 bg-white dark:bg-ink-900 shadow-soft hover:shadow-lift'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    {t.art}
                    <span className="font-mono text-3xl font-black text-ink-100 dark:text-ink-800">{t.step}</span>
                  </div>
                  <div className="mt-5 flex items-center gap-2">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">{t.name}</h3>
                    {t.tag && (
                      <span className="rounded-full bg-success-50 dark:bg-success-900/30 px-2 py-0.5 text-[10px] font-semibold text-success-700 dark:text-success-300">
                        {t.tag}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white">{t.headline}</div>
                  <div className="text-sm text-ink-500 dark:text-ink-400">{t.sub}</div>
                  <ul className="mt-5 flex-1 space-y-2">
                    {t.points.map((p) => (
                      <li key={p} className="flex items-start gap-2 text-sm text-ink-600 dark:text-ink-300">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-success-500" strokeWidth={3} /> {p}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={t.cta.href}
                    className={`group mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
                      t.featured
                        ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white shadow-glow hover:brightness-110'
                        : 'border border-ink-200 dark:border-ink-700 text-ink-800 dark:text-ink-100 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400'
                    }`}
                  >
                    {i === 0 && <MousePointerClick className="h-4 w-4" />}
                    {t.cta.label}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
