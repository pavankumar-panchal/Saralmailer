import { motion } from 'framer-motion';
import { ArrowRight, CreditCard, Gauge, ShieldCheck, Code2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { HeroDashboard } from './HeroDashboard';

const trustItems = [
  { icon: CreditCard, label: 'No Credit Card Required' },
  { icon: Gauge, label: 'Fast Verification' },
  { icon: ShieldCheck, label: 'Secure Processing' },
  { icon: Code2, label: 'Developer-Friendly API' },
];

export function Hero() {
  return (
    <section id="home" className="relative overflow-hidden pt-32 pb-16 lg:pt-40 lg:pb-24">
      {/* background */}
      <div aria-hidden className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
      <div aria-hidden className="absolute -top-40 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-brand-soft blur-3xl opacity-70 dark:opacity-30" />

      <div className="section-shell relative">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-10">
          <div className="max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-ink-200 dark:border-ink-700 bg-white/70 dark:bg-ink-900/70 backdrop-blur px-4 py-1.5 text-xs font-semibold text-ink-600 dark:text-ink-300 shadow-soft"
            >
              <span className="h-2 w-2 rounded-full bg-success-500 animate-pulse-soft" />
              Intelligent email verification, built for deliverability
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="text-4xl/[1.1] sm:text-5xl/[1.1] lg:text-[3.4rem]/[1.1] font-extrabold tracking-tight text-ink-900 dark:text-white"
            >
              Clean Your Email Lists.{' '}
              <span className="text-gradient">Protect Your Sender Reputation.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mt-6 text-lg leading-relaxed text-ink-500 dark:text-ink-400"
            >
              Verify email addresses with intelligent validation technology. Reduce bounces, improve
              deliverability and reach real customers with confidence.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="mt-8 flex flex-col sm:flex-row gap-3"
            >
              <Button href="#pricing" size="lg" className="group">
                Start Free – 100 Verifications Daily
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </Button>
              <Button href="#developers" size="lg" variant="secondary">
                Explore API
              </Button>
            </motion.div>

            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.5 }}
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
            <HeroDashboard />
          </div>
        </div>
      </div>
    </section>
  );
}
