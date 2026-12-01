import { MailCheck } from 'lucide-react';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <a href="#home" className={`inline-flex items-center gap-2.5 group ${className}`}>
      <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 shadow-glow group-hover:scale-105 transition-transform">
        <MailCheck className="h-5 w-5 text-white" strokeWidth={2.2} />
      </span>
      <span className="text-lg font-bold tracking-tight text-ink-900 dark:text-white">
        Saral<span className="text-gradient">Mailer</span>
      </span>
    </a>
  );
}
