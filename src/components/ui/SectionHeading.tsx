import { type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

type SectionHeadingProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  align?: 'center' | 'left';
};

export function SectionHeading({ eyebrow, title, description, align = 'center' }: SectionHeadingProps) {
  const alignment = align === 'center' ? 'text-center mx-auto items-center' : 'text-left items-start';
  return (
    <div className={`max-w-2xl flex flex-col gap-4 ${alignment}`}>
      {eyebrow && (
        <span className={`inline-flex items-center gap-2 ${align === 'center' ? 'self-center' : 'self-start'} rounded-full border border-brand-200 dark:border-brand-900 bg-brand-50 dark:bg-brand-950/60 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-brand-700 dark:text-brand-300`}>
          {eyebrow}
        </span>
      )}
      <h2 className="text-3xl/[1.2] sm:text-4xl/[1.15] lg:text-[2.75rem]/[1.15] font-bold tracking-tight text-ink-900 dark:text-white">
        {title}
      </h2>
      {description && (
        <p className="text-base sm:text-lg leading-relaxed text-ink-500 dark:text-ink-400">{description}</p>
      )}
    </div>
  );
}

export function LearnMore({ label = 'Learn more' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 dark:text-brand-400 group-hover:gap-2 transition-all">
      {label}
      <ChevronRight className="h-3.5 w-3.5" />
    </span>
  );
}
