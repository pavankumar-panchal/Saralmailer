import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Code2, CreditCard, KeyRound, Layers, SpellCheck, Timer, Trash2, Zap, type LucideIcon } from 'lucide-react';
import { Button } from '../ui/Button';
import { VerificationPipeline } from './VerificationPipeline';
import { Aurora } from '../fx/Aurora';
import { BlurText } from '../fx/BlurText';
import { Magnet } from '../fx/Magnet';
import { signupHref, site } from '@/config/site';

const facts: { icon: LucideIcon; label: string }[] = [
  { icon: Zap, label: `${site.freeChecksPerDay} free live checks a day` },
  { icon: Layers, label: '6 checks per address' },
  { icon: Timer, label: 'Answers in 1–5 s' },
  { icon: CreditCard, label: 'No credit card' },
  { icon: Code2, label: 'REST API + bulk lists' },
];

/** Decorative result chip floating beside the headline (wide screens only). */
function FloatChip({ icon: Icon, label, children, tint, className, delay = 0 }: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
  tint: string;
  className: string;
  delay?: number;
}) {
  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
      transition={{ opacity: { duration: 0.6, delay: 0.9 + delay }, scale: { duration: 0.6, delay: 0.9 + delay }, y: { duration: 6, repeat: Infinity, ease: 'easeInOut', delay } }}
      className={`pointer-events-none absolute hidden xl:block ${className}`}
    >
      <div className="glass-card flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lift">
        <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${tint}`}>
          <Icon className="h-4 w-4" />
        </span>
        <div className="text-left">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">{label}</div>
          <div className="font-mono text-xs font-semibold text-ink-900 dark:text-white">{children}</div>
        </div>
      </div>
    </motion.div>
  );
}

/** Headline + the live checker as one piece: the product is the hero. */
export function Hero() {
  return (
    <section id="home" className="relative overflow-hidden pb-16 pt-28 sm:pt-32 lg:pb-24 lg:pt-36">
      {/* background: WebGL aurora + masked grid */}
      <Aurora className="h-[62%] opacity-90 [mask-image:linear-gradient(to_bottom,black_40%,transparent)]" />
      <div aria-hidden className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]" />

      <div className="section-shell relative">
        <div className="relative mx-auto max-w-5xl text-center">
          <FloatChip icon={SpellCheck} label="Typo caught" tint="bg-brand-50 text-brand-600 dark:bg-brand-950/70 dark:text-brand-400" className="-left-20 top-[214px]">
            gmial.com <span className="text-ink-400">→</span> <span className="text-success-600 dark:text-success-400">gmail.com</span>
          </FloatChip>
          <FloatChip icon={Trash2} label="Disposable blocked" tint="bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-400" className="-right-16 top-[290px]" delay={1.2}>
            mailinator.com
          </FloatChip>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-ink-200 dark:border-ink-700 bg-white/70 dark:bg-ink-900/70 px-4 py-1.5 text-xs font-semibold text-ink-600 dark:text-ink-300 shadow-soft backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success-500" />
            </span>
            <span className="shiny-text shiny-text-light">Live email verification — try it below, no sign-up</span>
          </motion.div>

          <BlurText
            as="h1"
            immediate
            delay={0.1}
            stagger={0.07}
            className="text-4xl/[1.08] sm:text-5xl/[1.06] lg:text-[3.5rem]/[1.05] font-extrabold tracking-[-0.035em] text-ink-900 dark:text-white"
            text={[
              { text: 'Clean Your Email Lists. ' },
              { text: 'Protect Your Sender Reputation.', className: 'text-gradient-flow pb-1', breakBefore: true },
            ]}
          />

          <motion.p
            initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-500 dark:text-ink-400 sm:text-lg"
          >
            Check any address against syntax, DNS, mail servers and the mailbox itself — and catch typos,
            throwaway and shared inboxes before they bounce.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.65 }}
            className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"
          >
            <Magnet>
              <Button href={signupHref('free')} size="lg" className="group w-full sm:w-auto">
                <KeyRound className="h-4 w-4" />
                Get free API key
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Magnet>
            <Magnet strength={6}>
              <Button href="#developers" size="lg" variant="secondary" className="w-full sm:w-auto">
                <Code2 className="h-4 w-4" />
                View the API
              </Button>
            </Magnet>
          </motion.div>
        </div>

        {/* the live checker */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.75, ease: [0.21, 0.6, 0.35, 1] }}
          className="relative mt-12 sm:mt-14"
        >
          <div aria-hidden className="absolute -inset-x-6 -inset-y-8 rounded-[2.5rem] bg-gradient-brand-soft blur-2xl" />
          <VerificationPipeline />
        </motion.div>

        <motion.ul
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1.1 }}
          className="mx-auto mt-8 flex max-w-4xl flex-wrap items-center justify-center gap-x-6 gap-y-3"
        >
          {facts.map((f) => (
            <li key={f.label} className="flex items-center gap-2 text-xs font-medium text-ink-500 dark:text-ink-400">
              <f.icon className="h-4 w-4 shrink-0 text-brand-500" />
              {f.label}
            </li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
