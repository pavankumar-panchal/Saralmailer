import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, CreditCard, History as HistoryIcon, KeyRound, ListChecks, Lock, LogOut, MonitorSmartphone, Moon, Search, Sun, Trash2, UserCog, type LucideIcon } from 'lucide-react';
import { Btn, ErrorNote, Field, Input, KeyReveal, Loading } from '@/admin/ui';
import { label, num } from '@/admin/lib';
import { useTheme } from '@/hooks/useTheme';
import { site } from '@/config/site';
import { api, LOGOUT_EVENT, session, USER_EVENT, type User } from './api';
import Auth from './Auth';
import Single from './Single';
import Bulk from './Bulk';
import History from './History';
import Plans from './Plans';
import { Backdrop, Brand, Headline, Panel, PanelTitle } from './ui';
import { bigButton } from './style';

const NAV: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'check', label: 'Single check', icon: Search },
  { id: 'bulk', label: 'Bulk check', icon: ListChecks },
  { id: 'history', label: 'History', icon: HistoryIcon },
  { id: 'plans', label: 'Plans', icon: CreditCard },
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
        <a href="#/plans" className={`${bigButton} w-full sm:w-auto`}>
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

function NameCard({ user }: { user: User }) {
  const [name, setName] = useState(user.name);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api('profile', { body: { name } });
      setMsg({ ok: true, text: 'Name saved.' });
    } catch (e2) {
      setMsg({ ok: false, text: (e2 as Error).message });
    }
  };
  return (
    <Panel className="h-full p-6">
      <PanelTitle icon={UserCog} sub={user.email}>Your name</PanelTitle>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <Field label="Name">
          <Input autoComplete="name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        {msg && (msg.ok ? <p role="status" className="text-sm font-semibold text-success-600">{msg.text}</p> : <ErrorNote text={msg.text} />)}
        <Btn type="submit" variant="primary">Save name</Btn>
      </form>
    </Panel>
  );
}

function DeleteCard() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api('delete', { body: { password } });
      session.clear();
      window.location.assign(import.meta.env.BASE_URL);
    } catch (e2) {
      setErr((e2 as Error).message);
    }
  };
  return (
    <Panel className="h-full p-6">
      <PanelTitle icon={Trash2} sub="This cannot be undone">Delete account</PanelTitle>
      <p className="my-4 text-sm leading-relaxed text-ink-500 dark:text-ink-400">
        Your sign-in, API keys, lists, results and history are removed. Time left on a paid plan is lost. Payment records are kept for accounts.
      </p>
      {!open ? (
        <Btn variant="danger" icon={Trash2} onClick={() => setOpen(true)}>Delete my account</Btn>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <Field label="Your password, to confirm">
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
          </Field>
          {err && <ErrorNote text={err} />}
          <div className="flex gap-2">
            <Btn type="submit" variant="danger" icon={Trash2}>Delete for good</Btn>
            <Btn type="button" onClick={() => (setOpen(false), setPassword(''), setErr(null))}>Keep my account</Btn>
          </div>
        </form>
      )}
    </Panel>
  );
}

function DevicesCard() {
  const [others, setOthers] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api<{ others: number }>('sessions').then((r) => setOthers(r.others)).catch((e: Error) => setErr(e.message));
  }, []);
  const signOut = async () => {
    setErr(null);
    try {
      setOthers((await api<{ others: number }>('signout_others', { body: {} })).others);
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <Panel className="h-full p-6 md:col-span-2">
      <PanelTitle icon={MonitorSmartphone} sub="Where your account is signed in">Devices</PanelTitle>
      <p role="status" className="my-4 text-sm leading-relaxed text-ink-500 dark:text-ink-400">
        {others === null ? 'Checking…' : others === 0 ? 'Only this device is signed in.' : `Also signed in in ${others} other ${others === 1 ? 'place' : 'places'}. If that was not you, sign them out and change your password.`}
      </p>
      {err && <div className="mb-3"><ErrorNote text={err} /></div>}
      <Btn onClick={signOut} icon={LogOut} disabled={!others}>Sign out everywhere else</Btn>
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
      <NameCard user={user} />
      <DeleteCard />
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
      <DevicesCard />
      </div>
    </>
  );
}

/** True once the page has moved: the top bar then frosts over what passes under it. */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return scrolled;
}

export default function App() {
  const scrolled = useScrolled();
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

  // a visitor who chose a paid plan on the website signs up first, then lands on the plans
  const [next, setNext] = useState(() => (new URLSearchParams(window.location.search).get('next') === 'plans' ? 'plans' : null));
  useEffect(() => {
    if (!user || !next) return;
    setNext(null);
    window.history.replaceState(null, '', `${window.location.pathname}#/${next}`);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }, [user, next]);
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
    window.location.assign(import.meta.env.BASE_URL); // back to the website, where "Log in" is
  };
  const page = NAV.some((x) => x.id === route) ? route : 'check';

  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const used = user.daily_limit > 0 ? Math.min(100, (user.used_today / user.daily_limit) * 100) : 0;
  const link = (x: (typeof NAV)[number]) => (
    <a
      key={x.id}
      href={`#/${x.id}`}
      aria-current={page === x.id ? 'page' : undefined}
      className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11px] sm:flex-row sm:gap-3 sm:px-3.5 sm:py-2.5 sm:text-sm lg:flex-none lg:justify-start font-semibold transition-colors ${page === x.id ? 'text-ink-900 dark:text-white' : 'text-ink-500 hover:text-brand-600 dark:text-ink-400 dark:hover:text-brand-300'}`}
    >
      {page === x.id && <span className="absolute inset-0 rounded-xl bg-white/80 shadow-soft ring-1 ring-brand-200 dark:bg-brand-950/60 dark:ring-brand-900" />}
      <x.icon className="relative h-4 w-4 shrink-0" />
      <span className="relative whitespace-nowrap">{x.label}</span>
    </a>
  );
  return (
    <div className="relative min-h-screen bg-ink-50 dark:bg-ink-950">
      <Backdrop />

      {/* left menu */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-ink-200/60 bg-white/50 px-4 py-5 backdrop-blur-xl dark:border-ink-800/60 dark:bg-ink-950/40 lg:flex">
        <div className="px-1">
          <Brand href="#/check" />
        </div>
        <nav aria-label="Account" className="mt-8 flex flex-col gap-1">
          {NAV.map(link)}
        </nav>
        <div className="mt-auto space-y-4">
          <div className="rounded-2xl border border-ink-200/70 bg-white/70 p-4 dark:border-ink-800 dark:bg-ink-900/60">
            <div className="flex items-baseline justify-between text-xs text-ink-500 dark:text-ink-400">
              <span>Checks left today</span>
              <b className="text-sm tabular-nums text-ink-900 dark:text-white">{num(user.remaining)}</b>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-200/70 dark:bg-ink-800">
              <div className={`h-full rounded-full bg-gradient-to-r transition-all ${used >= 90 ? 'from-danger-500 to-rose-400' : 'from-brand-500 to-accent-500'}`} style={{ width: `${100 - used}%` }} />
            </div>
            <a href="#/plans" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
              Get a higher limit <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="flex justify-between px-1 text-xs text-ink-500 dark:text-ink-400">
            <a className="hover:text-brand-600" href={import.meta.env.BASE_URL}>Website</a>
            <a className="hover:text-brand-600" href={`mailto:${site.contactEmail}`}>Support</a>
          </div>
        </div>
      </aside>

      <div className="relative lg:pl-64">
        {/* top controls stay in reach: clear on the background at the top, frosted once the page scrolls */}
        <div className={`sticky top-0 z-30 border-b transition-colors duration-300 ${scrolled ? 'border-ink-200/70 bg-white/75 shadow-soft backdrop-blur-xl dark:border-ink-800/70 dark:bg-ink-950/75' : 'border-transparent'}`}>
        <header className="flex items-center gap-2 px-4 py-3 sm:px-6">
          <div className="lg:hidden">
            <Brand href="#/check" />
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Btn variant="ghost" size="sm" onClick={toggle} aria-label="Toggle theme" icon={dark ? Sun : Moon} />
            <a href="#/account" title={user.email} className="flex items-center gap-2 rounded-full py-0.5 pl-0.5 sm:pr-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-accent-600 text-xs font-bold text-white shadow-glow">{initials}</span>
              <span className="hidden max-w-[160px] truncate text-sm font-semibold text-ink-800 dark:text-ink-100 sm:block">{user.name}</span>
            </a>
            <Btn variant="ghost" size="sm" onClick={logout} icon={LogOut} aria-label="Sign out">
              <span className="hidden md:inline">Sign out</span>
            </Btn>
          </div>
        </header>
        <nav aria-label="Account" className="flex gap-0.5 px-2 pb-1 lg:hidden">
          {NAV.map(link)}
        </nav>
        </div>
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-4 sm:px-6 lg:px-10">
          {(page === 'check' || page === 'bulk') && <Meter user={user} />}
          {page === 'bulk' ? <Bulk user={user} /> : page === 'history' ? <History /> : page === 'plans' ? <Plans user={user} /> : page === 'account' ? <Account user={user} /> : <Single limit={user.remaining < 1} />}
        </main>
      </div>
    </div>
  );
}
