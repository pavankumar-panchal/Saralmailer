import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ChevronDown } from 'lucide-react';
import { Logo } from './Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Button } from '../ui/Button';
import { site, signedIn, signupHref } from '@/config/site';
import { LayoutDashboard, LogIn } from 'lucide-react';

export type NavItem = {
  label: string;
  href: string;
  children?: { label: string; description: string; href: string }[];
};

const navItems: NavItem[] = [
  { label: 'Home', href: '#home' },
  {
    label: 'Features',
    href: '#features',
    children: [
      { label: 'Live Demo', description: 'Watch an address run through every check', href: '#demo' },
      { label: 'Verification Suite', description: 'Single, bulk and real-time email checks', href: '#features' },
      { label: 'Results Dashboard', description: 'Charts, analytics and clean-list exports', href: '#dashboard' },
      { label: 'Access & Limits', description: 'Free checks, accounts and API keys', href: '#access' },
      { label: 'How It Works', description: 'From upload to clean list in four steps', href: '#how-it-works' },
    ],
  },
  {
    label: 'Solutions',
    href: '#use-cases',
    children: [
      { label: 'Use Cases', description: 'Agencies, SaaS, e-commerce and more', href: '#use-cases' },
      { label: 'Why SaralMailer', description: 'What sets the platform apart', href: '#why' },
      { label: 'Result Guide', description: 'What every status means and what to do', href: '#results-guide' },
    ],
  },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Developers', href: '#developers' },
  {
    label: 'Resources',
    href: '#faq',
    children: [
      { label: 'FAQ', description: 'Answers to common questions', href: '#faq' },
      { label: 'API Reference', description: 'Endpoints, keys and code examples', href: '#developers' },
      { label: 'Get API Access', description: 'Create an account and your API key', href: signupHref('free') },
    ],
  },
];

function Dropdown({ item }: { item: NavItem }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | null>(null);

  const show = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setOpen(true);
  };
  const hide = () => {
    timer.current = window.setTimeout(() => setOpen(false), 120);
  };

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  if (!item.children) {
    return (
      <a
        href={item.href}
        className="px-3 py-2 text-sm font-medium text-ink-600 dark:text-ink-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
      >
        {item.label}
      </a>
    );
  }

  return (
    <div className="relative" onMouseEnter={show} onMouseLeave={hide}>
      <button
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-ink-600 dark:text-ink-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
      >
        {item.label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-3"
          >
            <div className="rounded-2xl border border-ink-200/80 dark:border-ink-700/80 bg-white dark:bg-ink-900 p-2 shadow-lift ring-1 ring-black/[0.03]">
              {item.children.map((c) => (
                <a
                  key={c.label}
                  href={c.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-4 py-3 hover:bg-brand-50 dark:hover:bg-ink-800/70 transition-colors"
                >
                  <span className="block text-sm font-semibold text-ink-800 dark:text-ink-100">{c.label}</span>
                  <span className="block text-xs text-ink-500 dark:text-ink-400 mt-0.5">{c.description}</span>
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Navbar({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/80 dark:bg-ink-950/80 backdrop-blur-xl border-b border-ink-200/70 dark:border-ink-800/70 shadow-soft'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <nav className="section-shell flex h-16 items-center justify-between" aria-label="Main navigation">
        <Logo />

        <div className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => (
            <Dropdown key={item.label} item={item} />
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-2">
          <ThemeToggle dark={dark} onToggle={onToggleTheme} />
          {site.loginUrl && signedIn() ? (
            <Button variant="primary" size="sm" href={`${site.loginUrl}#/check`}>
              <LayoutDashboard className="h-4 w-4" /> My dashboard
            </Button>
          ) : (
            <>
              {site.loginUrl && (
                <Button variant="ghost" size="sm" href={site.loginUrl}>
                  <LogIn className="h-4 w-4" /> Log in
                </Button>
              )}
              <Button variant="primary" size="sm" href={signupHref('free')}>
                Get API key
              </Button>
            </>
          )}
        </div>

        <button
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-700 dark:text-ink-200"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((o) => !o)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="lg:hidden overflow-hidden border-b border-ink-200/70 dark:border-ink-800/70 bg-white/95 dark:bg-ink-950/95 backdrop-blur-xl"
          >
            <div className="section-shell py-4 flex flex-col gap-1">
              {navItems.map((item) => (
                <div key={item.label}>
                  <a
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-800 dark:text-ink-100 hover:bg-brand-50 dark:hover:bg-ink-900"
                  >
                    {item.label}
                  </a>
                  {item.children && (
                    <div className="ml-3 flex flex-col border-l border-ink-200 dark:border-ink-800">
                      {item.children.map((c) => (
                        <a
                          key={c.label}
                          href={c.href}
                          onClick={() => setMobileOpen(false)}
                          className={`rounded-lg px-3 py-2 text-sm text-ink-500 dark:text-ink-400 hover:text-brand-600 dark:hover:text-brand-400 ${['#why', '#dashboard', '#access'].includes(c.href) ? 'md:block hidden' : ''}`}
                        >
                          {c.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="mt-3 flex items-center gap-2 border-t border-ink-200 dark:border-ink-800 pt-4">
                <ThemeToggle dark={dark} onToggle={onToggleTheme} />
                {site.loginUrl && signedIn() ? (
                  <Button variant="primary" size="sm" href={`${site.loginUrl}#/check`} className="flex-1">
                    My dashboard
                  </Button>
                ) : (
                  <>
                    {site.loginUrl && (
                      <Button variant="secondary" size="sm" href={site.loginUrl} className="flex-1">
                        Log in
                      </Button>
                    )}
                    <Button variant="primary" size="sm" href={signupHref('free')} className="flex-1" onClick={() => setMobileOpen(false)}>
                      Get API key
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
