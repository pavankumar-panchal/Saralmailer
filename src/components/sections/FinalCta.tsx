import { ArrowRight, KeyRound } from 'lucide-react';
import { Button } from '../ui/Button';
import { Reveal } from '../ui/Reveal';
import { Aurora } from '../fx/Aurora';
import { BlurText } from '../fx/BlurText';
import { Magnet } from '../fx/Magnet';
import { signupHref, site } from '@/config/site';

export function FinalCta() {
  return (
    <section className="relative overflow-hidden py-20 lg:py-28">
      {/* aurora rising from the bottom edge (canvas flipped vertically) */}
      <Aurora
        colors={['#8b5cf6', '#3186fc', '#22d3ee']}
        amplitude={1.3}
        className="-scale-y-100 opacity-80 [mask-image:linear-gradient(to_bottom,black_30%,transparent)]"
      />
      <div aria-hidden className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_60%_70%_at_50%_50%,black,transparent)]" />

      <div className="section-shell relative">
        <Reveal>
          <div className="border-beam mx-auto max-w-3xl rounded-[2rem] border border-ink-200/70 dark:border-ink-700/70 bg-white/75 dark:bg-ink-900/70 backdrop-blur-xl px-8 py-14 text-center shadow-lift sm:px-14">
            <BlurText
              as="h2"
              stagger={0.06}
              className="text-3xl/[1.2] sm:text-4xl/[1.15] lg:text-[2.75rem]/[1.12] font-extrabold tracking-[-0.03em] text-ink-900 dark:text-white"
              text={[{ text: 'Start With a ' }, { text: 'Clean Email List', className: 'text-gradient-flow pb-1' }, { text: ' Today.' }]}
            />
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink-500 dark:text-ink-400">
              Make every email count. Verify your contacts before launching your next campaign.
            </p>
            <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Magnet>
                <Button href={signupHref('free')} size="lg" className="group w-full sm:w-auto">
                  <KeyRound className="h-4 w-4" />
                  Get free API key
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                </Button>
              </Magnet>
              <Magnet strength={6}>
                <Button href="#demo" size="lg" variant="secondary" className="w-full sm:w-auto">
                  Try a live check
                </Button>
              </Magnet>
            </div>
            <p className="mt-6 text-xs text-ink-500 dark:text-ink-400">
              {site.freeChecksPerDay} free live checks a day without an account · {site.freeAccountDaily} a day with a free account · No credit card
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
