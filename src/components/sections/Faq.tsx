import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { faqs } from '@/data/content';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="py-20 lg:py-28">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="FAQ"
            title={<>Frequently asked questions</>}
            description="Everything you need to know about email verification and how SaralMailer fits into your workflow."
          />
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <div className="mx-auto max-w-3xl divide-y divide-ink-200 dark:divide-ink-800 rounded-3xl border border-ink-200/80 dark:border-ink-700/80 bg-white dark:bg-ink-900 shadow-soft overflow-hidden">
            {faqs.map((f, i) => {
              const isOpen = open === i;
              return (
                <div key={f.question}>
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left hover:bg-ink-50/70 dark:hover:bg-ink-800/40 transition-colors"
                  >
                    <span className={`text-sm sm:text-base font-semibold transition-colors ${isOpen ? 'text-brand-600 dark:text-brand-400' : 'text-ink-800 dark:text-ink-100'}`}>
                      {f.question}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.25 }}
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${isOpen ? 'border-brand-400 text-brand-600 dark:text-brand-400' : 'border-ink-300 dark:border-ink-600 text-ink-500 dark:text-ink-400'}`}
                    >
                      <Plus className="h-4 w-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-6 text-sm leading-relaxed text-ink-500 dark:text-ink-400">{f.answer}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
