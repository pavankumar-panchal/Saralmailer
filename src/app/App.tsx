import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, KeyRound, ListChecks, Lock, LogOut, Moon, Search, Sun, UserCog, type LucideIcon } from 'lucide-react';
import { Btn, ErrorNote, Field, Input, KeyReveal, Loading } from '@/admin/ui';
import { label, num } from '@/admin/lib';
import { useTheme } from '@/hooks/useTheme';
import { site } from '@/config/site';
import { api, LOGOUT_EVENT, session, USER_EVENT, type User } from './api';
import Auth from './Auth';
import Single from './Single';
import Bulk from './Bulk';
import { Backdrop, Brand, Headline, Panel, PanelTitle } from './ui';
import { bigButton } from './style';

const NAV: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'check', label: 'Single check', icon: Search },
  { id: 'bulk', label: 'Bulk check', icon: ListChecks },
  { id: 'account', label: 'My account', icon: UserCog },
];

function useRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, '');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

const upgradeHref = (u: User) =>
  `mailto:${site.contactEmail}?subject=${encodeURIComponent('Higher limit for my SaralMailer account')}&body=${encodeURIComponent(`Account: ${u.email}\nChecks needed per day: `)}`;

function Meter({ user }: { user: User }) {
  const pct = user.daily_limit > 0 ? Math.min(100, (user.used_today / user.daily_limit) * 100) : 0;
  const left = 100 - pct;
  const stats = [
    ['Used today', num(user.used_today)],
    ['Daily limit', num(user.daily_limit)],
    ['Per list', num(user.max_per_upload)],
    ['Plan', label(user.plan)],
  ];
  return (
    <Panel className="mb-10 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 40 40" className="h-20 w-20 -rotate-90" aria-hidden>
            <defs>
              <linearGradient id="quota" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={pct >= 90 ? '#ef4444' : '#3186fc'} />
                <stop offset="1" stopColor={pct >= 90 ? '#fb7185' : '#8b5cf6'} />
              </linearGradient>
            </defs>
            <circle cx="20" cy="20" r="16" fill="none" strokeWidth="4" className="stroke-ink-200 dark:stroke-ink-800" />
            <circle cx="20" cy="20" r="16" fill="none" strokeWidth="4" strokeLinecap="round" stroke="url(#quota)" pathLength={100} strokeDasharray={`${left} 100`} className="transition-all duration-700" />
          </svg>
          <div>
            <div className="text-4xl font-extrabold tabular-nums tracking-tight text-ink-900 dark:text-white">{num(user.remaining)}</div>
            <div className="text-sm text-ink-500 dark:text-ink-400">checks left today</div>
          </div>
        </div>
        <dl className="grid w-full grid-cols-2 gap-4 sm:w-auto sm:flex-1 sm:grid-cols-4">
          {stats.map(([k, v]) => (
            <div key={k} className="border-l-2 border-brand-500/30 pl-3">
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">{k}</dt>
              <dd className="mt-0.5 text-base font-bold tabular-nums text-ink-900 dark:text-white">{v}</dd>
            </div>
          ))}
        </dl>
        <a href={upgradeHref(user)} className={`${bigButton} w-full sm:w-auto`}>
          Get a higher limit <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>
    </Panel>
  );
}

function ApiKeyCard() {
  const [made, setMade] = useState<{ key: string; endpoint: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    setErr(null);
    try {
      setMade(await api('apikey', { body: {} }));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel className="h-full p-6">
      <PanelTitle icon={KeyRound} sub="Check addresses from your own software">API key</PanelTitle>
      <p className="my-4 text-sm leading-relaxed text-ink-500 dark:text-ink-400">It uses the same daily limit. A new key replaces the one you made before.</p>
      {made && (
        <div className="mb-3 space-y-2">
          <KeyReveal value={made.key} />
          <code className="block break-all rounded-lg bg-ink-100 px-3 py-2 font-mono text-[11px] text-ink-700 dark:bg-ink-950 dark:text-ink-300">GET {made.endpoint}?email=name@company.com (header X-API-Key)</code>
        </div>
      )}
      {err && <div className="mb-3"><ErrorNote text={err} /></div>}
      <Btn onClick={create} loading={busy} icon={KeyRound}>Create a new key</Btn>
    </Panel>
  );
}

function Account({ user }: { user: User }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api('password', { body: { current, next } });
      setCurrent('');
      setNext('');
      setMsg({ ok: true, text: 'Password changed.' });
    } catch (e2) {
      setMsg({ ok: false, text: (e2 as Error).message });
    }
  };
  return (
    <>
      <Headline title="Your account," accent={`${user.name.split(' ')[0]}.`} sub={user.email} />
      <div className="grid items-stretch gap-5 md:grid-cols-2">
      <ApiKeyCard />
      <Panel className="h-full p-6">
        <PanelTitle icon={Lock} sub="At least 8 characters">Change password</PanelTitle>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <Field label="Current password">
            <Input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </Field>
          <Field label="New password">
            <Input type="password" autoComplete="new-password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} required />
          </Field>
          {msg && (msg.ok ? <p role="status" className="text-sm font-semibold text-success-600">{msg.text}</p> : <ErrorNote text={msg.text} />)}
          <Btn type="submit" variant="primary">Save password</Btn>
        </form>
      </Panel>
      </div>
    </>
  );
}

export default function App() {
  const { dark, toggle } = useTheme();
  const route = useRoute();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(Boolean(session.get()));
  const [down, setDown] = useState<string | null>(null);

  useEffect(() => {
    const changed = (e: Event) => setUser((e as CustomEvent<User>).detail);
    const out = () => setUser(null);
    window.addEventListener(USER_EVENT, changed);
    window.addEventListener(LOGOUT_EVENT, out);
    if (session.get()) {
      api<{ user: User }>('me')
        .catch((e: Error & { status?: number }) => e.status !== 401 && setDown(e.message)) // a server hiccup keeps the sign-in
        .finally(() => setChecking(false));
    }
    return () => {
      window.removeEventListener(USER_EVENT, changed);
      window.removeEventListener(LOGOUT_EVENT, out);
    };
  }, []);

  if (checking) return <Loading />;
  if (!user && down && session.get()) {
    return <div className="mx-auto max-w-md space-y-3 p-8"><ErrorNote text={down} /><Btn onClick={() => window.location.reload()}>Try again</Btn></div>;
  }
  if (!user) {
    const mode = route === 'signup' || route === 'forgot' ? route : 'login';
    return <Auth key={mode} mode={mode} onDone={setUser} />;
  }

  const logout = async () => {
    await api('logout', { body: {} }).catch(() => {});
    session.clear();
    window.location.hash = '/login';
    setUser(null);
  };
  const page = NAV.some((x) => x.id === route) ? route : 'check';

  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-ink-50 dark:bg-ink-950">
      <Backdrop />
      <header className="sticky top-0 z-30 px-3 pt-3">
        <div className="glass-card mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl px-4 py-2.5 shadow-soft">
          <Brand />
          <nav aria-label="Account" className="order-3 flex w-full gap-1 sm:order-none sm:w-auto">
            {NAV.map((x) => (
              <a
                key={x.id}
                href={`#/${x.id}`}
                aria-current={page === x.id ? 'page' : undefined}
                className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold transition-colors sm:flex-none sm:px-3.5 ${page === x.id ? 'text-ink-900 dark:text-white' : 'text-ink-500 hover:text-brand-600 dark:text-ink-400 dark:hover:text-brand-300'}`}
              >
                {page === x.id && <motion.span layoutId="tab" className="absolute inset-0 rounded-xl bg-brand-50 ring-1 ring-brand-200 dark:bg-brand-950/70 dark:ring-brand-900" />}
                <x.icon className="relative hidden h-4 w-4 sm:block" />
                <span className="relative whitespace-nowrap">{x.label}</span>
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <Btn variant="ghost" size="sm" onClick={toggle} aria-label="Toggle theme" icon={dark ? Sun : Moon} />
            <a href="#/account" title={user.email} className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-accent-600 text-xs font-bold text-white shadow-glow">
              {initials}
            </a>
            <Btn variant="ghost" size="sm" onClick={logout} icon={LogOut} aria-label="Sign out">
              <span className="hidden md:inline">Sign out</span>
            </Btn>
          </div>
        </div>
      </header>
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Meter user={user} />
        {page === 'bulk' ? <Bulk user={user} /> : page === 'account' ? <Account user={user} /> : <Single limit={user.remaining < 1} />}
      </main>
      <footer className="relative border-t border-ink-200/70 dark:border-ink-800/70">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-ink-500 dark:text-ink-400">
          <span>© {new Date().getFullYear()} SaralMailer</span>
          <span className="flex gap-5">
            <a className="hover:text-brand-600" href={import.meta.env.BASE_URL}>Back to website</a>
            <a className="hover:text-brand-600" href={`mailto:${site.contactEmail}`}>Support</a>
          </span>
        </div>
      </footer>
    </div>
  );
}
