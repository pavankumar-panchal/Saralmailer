import { motion } from 'framer-motion';
import { Upload, Cpu, Filter, Download } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';

const steps = [
  {
    icon: Upload,
    title: 'Upload Your Email List',
    description: 'Drag in a CSV or paste addresses — everything from a handful to hundreds of thousands.',
  },
  {
    icon: Cpu,
    title: 'Intelligent Email Verification',
    description: 'Six layered checks run on every address: syntax, domain, MX, SMTP, disposable and role-based.',
  },
  {
    icon: Filter,
    title: 'Identify Invalid and Risky Emails',
    description: 'Each contact is labeled valid, invalid, risky or unknown so you can decide with confidence.',
  },
  {
    icon: Download,
    title: 'Download Your Clean Email List',
    description: 'Export the verified list as CSV, ready for your campaign or CRM import.',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 lg:py-28">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="How it works"
            title="From messy list to clean list in four steps"
          />
        </Reveal>

        <div className="relative mt-16">
          {/* connecting line (desktop) */}
          <motion.div
            aria-hidden
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.4, ease: 'easeInOut' }}
            className="absolute left-0 right-0 top-7 hidden lg:block h-0.5 origin-left bg-gradient-to-r from-brand-500 via-accent-500 to-brand-500 opacity-40"
          />
          {/* light pulse travelling along the line */}
          <div aria-hidden className="absolute left-0 right-0 top-[27px] hidden lg:block h-1 overflow-hidden">
            <div className="animate-beam-x absolute h-full w-[15%] rounded-full bg-gradient-to-r from-transparent via-accent-400 to-transparent blur-[1px]" />
          </div>

          <ol className="grid gap-10 lg:grid-cols-4 lg:gap-6">
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.15}>
                <li className="relative flex flex-col items-start gap-4 lg:items-center lg:text-center">
                  <div className="relative">
                    <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-brand text-white shadow-glow">
                      <s.icon className="h-6 w-6" />
                    </div>
                    <span className="absolute -right-2 -top-2 z-20 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white dark:border-ink-950 bg-ink-900 dark:bg-white text-[11px] font-bold text-white dark:text-ink-900">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-ink-900 dark:text-white">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">{s.description}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
