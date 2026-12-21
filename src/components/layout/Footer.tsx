import { Linkedin, Mail, Youtube, type LucideIcon } from 'lucide-react';
import { Logo } from './Logo';
import { externalProps, mailtoHref, signupHref, site } from '@/config/site';

type FooterLink = { label: string; href: string | null };

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Live Demo', href: '#demo' },
      { label: 'Features', href: '#features' },
      { label: 'Result Guide', href: '#results-guide' },
      { label: 'Pricing', href: '#pricing' },
    ],
  },
  {
    title: 'Developers',
    links: [
      { label: 'API Reference', href: site.docsUrl ?? '#developers' },
      { label: 'Get API Key', href: signupHref('free') },
      { label: 'Log In', href: site.loginUrl },
      { label: 'FAQ', href: '#faq' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', href: site.aboutUrl },
      { label: 'Contact', href: site.contactUrl ?? mailtoHref('Hello SaralMailer') },
      { label: 'Blog', href: site.blogUrl },
      { label: 'Privacy Policy', href: site.privacyUrl },
      { label: 'Terms & Conditions', href: site.termsUrl },
    ],
  },
];

const socials: { label: string; href: string | null; icon: LucideIcon }[] = [
  { label: `${site.name} on LinkedIn`, href: site.social.linkedin, icon: Linkedin },
  { label: `${site.name} on YouTube`, href: site.social.youtube, icon: Youtube },
];

export function Footer() {
  // links without a configured URL are omitted rather than rendered as dead links
  const cols = columns
    .map((c) => ({ ...c, links: c.links.filter((l): l is { label: string; href: string } => Boolean(l.href)) }))
    .filter((c) => c.links.length > 0);
  const liveSocials = socials.filter((s): s is typeof s & { href: string } => Boolean(s.href));

  return (
    <footer className="border-t border-ink-200 dark:border-ink-800 bg-ink-50/70 dark:bg-ink-950">
      <div className="section-shell py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-500 dark:text-ink-400">
              Intelligent email verification and list cleaning — protect your sender reputation and reach real customers.
            </p>
            <a
              href={`mailto:${site.contactEmail}`}
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-ink-600 dark:text-ink-300 transition-colors hover:text-brand-600 dark:hover:text-brand-400"
            >
              <Mail className="h-4 w-4" /> {site.contactEmail}
            </a>
            {liveSocials.length > 0 && (
              <div className="mt-6 flex items-center gap-3">
                {liveSocials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    aria-label={s.label}
                    {...externalProps(s.href)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200 dark:border-ink-700 text-ink-500 dark:text-ink-400 transition-colors hover:border-brand-300 hover:text-brand-600 dark:hover:text-brand-400"
                  >
                    <s.icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {cols.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="text-xs font-bold uppercase tracking-widest text-ink-500 dark:text-ink-400">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      {...externalProps(l.href)}
                      className="text-sm text-ink-600 dark:text-ink-300 transition-colors hover:text-brand-600 dark:hover:text-brand-400"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-ink-200 dark:border-ink-800 pt-6 sm:flex-row">
          <p className="text-xs text-ink-500 dark:text-ink-400">
            © {new Date().getFullYear()} {site.name}. All rights reserved.
          </p>
          <p className="text-xs text-ink-500 dark:text-ink-400">Made for better deliverability.</p>
        </div>
      </div>
    </footer>
  );
}
