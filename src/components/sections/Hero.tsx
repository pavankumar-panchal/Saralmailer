import { motion } from 'framer-motion';
import { ArrowRight, CreditCard, KeyRound, ShieldCheck, Code2, Zap } from 'lucide-react';
import { Button } from '../ui/Button';
import { HeroDashboard } from './HeroDashboard';
import { Aurora } from '../fx/Aurora';
import { BlurText } from '../fx/BlurText';
import { Magnet } from '../fx/Magnet';
import { TiltCard } from '../fx/TiltCard';
import { signupHref, site } from '@/config/site';

const trustItems = [
  { icon: Zap, label: `${site.freeChecksPerDay} free live checks a day` },
  { icon: CreditCard, label: 'No credit card required' },
  { icon: ShieldCheck, label: 'API key stays server-side' },
  { icon: Code2, label: 'REST API + bulk lists' },
];

export function Hero() {
  return (
    <section id="home" className="relative overflow-hidden pt-32 pb-16 lg:pt-40 lg:pb-24">
      {/* background: WebGL aurora + masked grid + bottom fade into the next section */}
      <Aurora className="h-[70%] opacity-90 [mask-image:linear-gradient(to_bottom,black_40%,transparent)]" />
      <div aria-hidden className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />

      <div className="section-shell relative">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-10">
          <div className="max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-ink-200 dark:border-ink-700 bg-white/70 dark:bg-ink-900/70 backdrop-blur px-4 py-1.5 text-xs font-semibold text-ink-600 dark:text-ink-300 shadow-soft"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success-500" />
              </span>
              <span className="shiny-text shiny-text-light">Intelligent email verification, built for deliverability</span>
            </motion.div>

            <BlurText
              as="h1"
              immediate
              delay={0.1}
              stagger={0.07}
              className="text-4xl/[1.1] sm:text-5xl/[1.1] lg:text-[3.6rem]/[1.06] font-extrabold tracking-[-0.035em] text-ink-900 dark:text-white"
              text={[
                { text: 'Clean Your Email Lists. ' },
                { text: 'Protect Your Sender Reputation.', className: 'text-gradient-flow pb-1' },
              ]}
            />

            <motion.p
              initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.8, delay: 0.55 }}
              className="mt-6 text-lg leading-relaxed text-ink-500 dark:text-ink-400"
            >
              Verify email addresses with intelligent validation technology. Reduce bounces, improve
              deliverability and reach real customers with confidence.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.7 }}
              className="mt-8 flex flex-col sm:flex-row gap-3"
            >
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
            </motion.div>

            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.9 }}
              className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4"
            >
              {trustItems.map((t) => (
                <li key={t.label} className="flex items-center gap-2 text-xs font-medium text-ink-500 dark:text-ink-400">
                  <t.icon className="h-4 w-4 shrink-0 text-brand-500" />
                  {t.label}
                </li>
              ))}
            </motion.ul>
          </div>

          <div className="lg:pl-6">
            <TiltCard max={5}>
              <HeroDashboard />
            </TiltCard>
          </div>
        </div>
      </div>
    </section>
  );
}
