import { Linkedin, Youtube } from 'lucide-react';
import { Logo } from './Logo';

const columns: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Email Verification', href: '#features' },
      { label: 'Bulk Verification', href: '#features' },
      { label: 'API', href: '#developers' },
      { label: 'Pricing', href: '#pricing' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Documentation', href: '#developers' },
      { label: 'API Reference', href: '#developers' },
      { label: 'Help Center', href: '#faq' },
      { label: 'Blog', href: '#home' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', href: '#home' },
      { label: 'Contact', href: '#home' },
      { label: 'Privacy Policy', href: '#home' },
      { label: 'Terms & Conditions', href: '#home' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-ink-200 dark:border-ink-800 bg-ink-50/70 dark:bg-ink-950">
      <div className="section-shell py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-500 dark:text-ink-400">
              Intelligent email verification and list cleaning — protect your sender reputation and reach real customers.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <a
                href="https://www.linkedin.com"
                aria-label="SaralMailer on LinkedIn"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200 dark:border-ink-700 text-ink-500 dark:text-ink-400 hover:text-brand-600 dark:hover:text-brand-400 hover:border-brand-300 transition-colors"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href="https://www.youtube.com"
                aria-label="SaralMailer on YouTube"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200 dark:border-ink-700 text-ink-500 dark:text-ink-400 hover:text-brand-600 dark:hover:text-brand-400 hover:border-brand-300 transition-colors"
              >
                <Youtube className="h-4 w-4" />
              </a>
            </div>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="text-xs font-bold uppercase tracking-widest text-ink-500 dark:text-ink-400">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href} className="text-sm text-ink-600 dark:text-ink-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-ink-200 dark:border-ink-800 pt-6">
          <p className="text-xs text-ink-500 dark:text-ink-400">© 2026 SaralMailer. All Rights Reserved.</p>
          <p className="text-xs text-ink-500 dark:text-ink-400">Made for better deliverability.</p>
        </div>
      </div>
    </footer>
  );
}
