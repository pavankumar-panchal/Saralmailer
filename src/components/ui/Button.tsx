import { type ButtonHTMLAttributes, type MouseEventHandler, type ReactNode } from 'react';
import { externalProps } from '@/config/site';

type Variant = 'primary' | 'secondary' | 'ghost' | 'dark';
type Size = 'sm' | 'md' | 'lg';

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & {
  variant?: Variant;
  size?: Size;
  /** Renders a link instead of a button; external URLs open in a new tab. */
  href?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  children: ReactNode;
};

const base =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-ink-950 disabled:opacity-50 disabled:pointer-events-none';

const variants: Record<Variant, string> = {
  primary:
    'text-white bg-gradient-to-r from-brand-600 to-accent-600 shadow-glow hover:shadow-lift hover:brightness-110 active:scale-[0.98]',
  secondary:
    'text-ink-800 dark:text-ink-100 bg-white dark:bg-ink-900 border border-ink-200 dark:border-ink-700 shadow-soft hover:border-brand-300 dark:hover:border-brand-500/60 hover:shadow-lift hover:-translate-y-0.5 active:scale-[0.98]',
  ghost:
    'text-ink-700 dark:text-ink-300 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-brand-50 dark:hover:bg-ink-900 active:scale-[0.98]',
  dark: 'text-white bg-ink-900 dark:bg-white dark:text-ink-900 hover:bg-ink-800 dark:hover:bg-ink-100 active:scale-[0.98]',
};

const sizes: Record<Size, string> = {
  sm: 'text-sm px-4 py-2',
  md: 'text-sm px-5 py-2.5',
  lg: 'text-base px-7 py-3.5',
};

export function Button({ variant = 'primary', size = 'md', href, onClick, children, className = '', type = 'button', ...rest }: ButtonProps) {
  const cls = `${base} ${variants[variant]} ${sizes[size]} ${className}`;
  if (href) {
    return (
      <a href={href} onClick={onClick} className={cls} aria-label={rest['aria-label']} {...externalProps(href)}>
        {children}
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} className={cls} {...rest}>
      {children}
    </button>
  );
}
