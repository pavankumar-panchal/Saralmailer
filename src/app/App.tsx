import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, ListChecks, LogOut, MailCheck, Moon, Search, Sun, UserCog, type LucideIcon } from 'lucide-react';
import { Btn, Card, ErrorNote, Field, Input, KeyReveal, Loading, PageHead } from '@/admin/ui';
import { label, num } from '@/admin/lib';
import { useTheme } from '@/hooks/useTheme';
import { site } from '@/config/site';
import { api, LOGOUT_EVENT, session, USER_EVENT, type User } from './api';
import Auth from './Auth';
import Single from './Single';
import Bulk from './Bulk';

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
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink-200/80 bg-white px-5 py-4 shadow-soft dark:border-ink-800 dark:bg-ink-900">
      <div className="min-w-[220px] flex-1">
        <div className="flex items-baseline justify-between gap-2 text-sm text-ink-500 dark:text-ink-400">
          <span>
            <b className="text-2xl font-extrabold tabular-nums text-ink-900 dark:text-white">{num(user.remaining)}</b> checks left today
          </span>
          <span className="text-xs tabular-nums">{num(user.used_today)} of {num(user.daily_limit)} used · {label(user.plan)} plan</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
          <div className={`h-full rounded-full bg-gradient-to-r transition-all ${pct >= 90 ? 'from-danger-500 to-rose-400' : 'from-brand-500 to-accent-500'}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      <a href={upgradeHref(user)} className="rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-glow hover:brightness-110">
        Get a higher limit
      </a>
    </div>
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
    <Card title="API key" className="max-w-md">
      <p className="mb-3 text-sm text-ink-500 dark:text-ink-400">Check addresses from your own software. It uses the same daily limit. A new key replaces the one you made before.</p>
      {made && (
        <div className="mb-3 space-y-2">
          <KeyReveal value={made.key} />
          <code className="block break-all rounded-lg bg-ink-100 px-3 py-2 font-mono text-[11px] text-ink-700 dark:bg-ink-950 dark:text-ink-300">GET {made.endpoint}?email=name@company.com (header X-API-Key)</code>
        </div>
      )}
      {err && <div className="mb-3"><ErrorNote text={err} /></div>}
      <Btn onClick={create} loading={busy} icon={KeyRound}>Create a new key</Btn>
    </Card>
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
      <PageHead title="My account" sub={`${user.name} · ${user.email}`} />
      <div className="grid items-start gap-5 md:grid-cols-2">
      <ApiKeyCard />
      <Card title="Change password" className="max-w-md">
        <form onSubmit={submit} className="space-y-3">
          <Field label="Current password">
            <Input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </Field>
          <Field label="New password" hint="At least 8 characters">
            <Input type="password" autoComplete="new-password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} required />
          </Field>
          {msg && (msg.ok ? <p role="status" className="text-sm font-semibold text-success-600">{msg.text}</p> : <ErrorNote text={msg.text} />)}
          <Btn type="submit" variant="primary">Save password</Btn>
        </form>
      </Card>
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

  return (
    <div className="min-h-screen bg-ink-50 dark:bg-ink-950">
      <header className="sticky top-0 z-30 border-b border-ink-200/80 bg-white/90 backdrop-blur-xl dark:border-ink-800 dark:bg-ink-900/90">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <a href={import.meta.env.BASE_URL} className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-brand text-white shadow-glow">
              <MailCheck className="h-[18px] w-[18px]" />
            </span>
            <span className="text-base font-extrabold tracking-tight text-ink-900 dark:text-white">
              Saral<span className="text-gradient">Mailer</span>
            </span>
          </a>
          <nav aria-label="Account" className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            {NAV.map((x) => (
              <a
                key={x.id}
                href={`#/${x.id}`}
                aria-current={page === x.id ? 'page' : undefined}
                className={`flex flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold sm:flex-none sm:px-3 ${page === x.id ? 'bg-brand-50 text-ink-900 ring-1 ring-brand-200 dark:bg-brand-950/60 dark:text-white dark:ring-brand-900' : 'text-ink-500 hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-ink-800'}`}
              >
                <x.icon className="hidden h-4 w-4 sm:block" />
                {x.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Btn variant="ghost" size="sm" onClick={toggle} aria-label="Toggle theme" icon={dark ? Sun : Moon} />
            <Btn variant="ghost" size="sm" onClick={logout} icon={LogOut}>Sign out</Btn>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Meter user={user} />
        {page === 'bulk' ? <Bulk user={user} /> : page === 'account' ? <Account user={user} /> : <Single limit={user.remaining < 1} />}
      </main>
    </div>
  );
}
