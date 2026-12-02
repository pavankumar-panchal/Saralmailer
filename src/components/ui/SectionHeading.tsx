import { type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { BlurText } from '../fx/BlurText';

type SectionHeadingProps = {
  eyebrow?: string;
  /** Plain strings get a word-by-word blur-in; pass a node for custom markup. */
  title: ReactNode;
  description?: string;
  align?: 'center' | 'left';
};

const titleCls =
  'text-3xl/[1.2] sm:text-4xl/[1.15] lg:text-[2.75rem]/[1.12] font-bold tracking-[-0.03em] text-ink-900 dark:text-white';

export function SectionHeading({ eyebrow, title, description, align = 'center' }: SectionHeadingProps) {
  const alignment = align === 'center' ? 'text-center mx-auto items-center' : 'text-left items-start';
  return (
    <div className={`max-w-2xl flex flex-col gap-4 ${alignment}`}>
      {eyebrow && (
        <span className={`inline-flex items-center gap-2 ${align === 'center' ? 'self-center' : 'self-start'} rounded-full border border-brand-200 dark:border-brand-900 bg-brand-50 dark:bg-brand-950/60 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-brand-700 dark:text-brand-300`}>
          {eyebrow}
        </span>
      )}
      {typeof title === 'string' ? (
        <BlurText as="h2" text={title} stagger={0.05} className={titleCls} />
      ) : (
        <h2 className={titleCls}>{title}</h2>
      )}
      {description && (
        <p className="text-base sm:text-lg leading-relaxed text-ink-500 dark:text-ink-400">{description}</p>
      )}
    </div>
  );
}

export function LearnMore({ href, label = 'Learn more', context }: { href: string; label?: string; context?: string }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-1 rounded text-sm font-semibold text-brand-600 dark:text-brand-400 transition-all hover:gap-2 group-hover:gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      {label}
      {context && <span className="sr-only"> about {context}</span>}
      <ChevronRight className="h-3.5 w-3.5" aria-hidden />
    </a>
  );
}
