import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ClipboardList,
  ExternalLink,
  Gauge,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  IndianRupee,
  Moon,
  ScrollText,
  Settings as SettingsIcon,
  ShieldCheck,
  Sun,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { api, ApiError, LOGOUT_EVENT, session, type Admin } from './api';
import { Badge, Btn, ErrorNote, Field, Input, Loading } from './ui';

const Overview = lazy(() => import('./pages/Overview'));
const WebUsers = lazy(() => import('./pages/Users'));
const Checks = lazy(() => import('./pages/Checks'));
const Clients = lazy(() => import('./pages/Clients'));
const ClientDetail = lazy(() => import('./pages/ClientDetail'));
const Settings = lazy(() => import('./pages/Settings'));
const CodeMail = lazy(() => import('./pages/CodeMail'));
const Payments = lazy(() => import('./pages/Payments'));
const Admins = lazy(() => import('./pages/Admins'));
const Audit = lazy(() => import('./pages/Audit'));
const Account = lazy(() => import('./pages/Account'));

/* ───────────────────────── routing (hash) ───────────────────────── */

function useRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, '') || 'overview';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

const NAV: { id: string; label: string; icon: LucideIcon; owner?: boolean }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'checks', label: 'Website checks', icon: ClipboardList },
  { id: 'clients', label: 'API clients & keys', icon: KeyRound },
  { id: 'settings', label: 'Website limits', icon: Gauge },
  { id: 'mail', label: 'Code mail (SMTP)', icon: Mail, owner: true },
  { id: 'pay', label: 'Payments', icon: IndianRupee, owner: true },
  { id: 'admins', label: 'Admins', icon: ShieldCheck, owner: true },
  { id: 'audit', label: 'Audit log', icon: ScrollText },
  { id: 'account', label: 'My account', icon: UserCog },
];

/* ───────────────────────── sign in ───────────────────────── */

function Login({ onDone }: { onDone: (a: Admin) => void }) {
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [code, setCode] = useState<string | null>(null); // asked for once the server says so
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ token: string; admin: Admin }>('login', { method: 'POST', body: { username, password, code: code ?? '' } });
      session.set(r.token);
      onDone(r.admin);
    } catch (e2) {
      if ((e2 as ApiError).code === 'code_required') setCode('');
      else setErr((e2 as ApiError).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-50 px-4 dark:bg-ink-950">
      <div aria-hidden className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_60%_60%_at_50%_40%,black,transparent)]" />
      <div aria-hidden className="absolute left-1/2 top-1/3 h-[420px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-brand-400/30 via-accent-400/30 to-cyan-300/30 blur-3xl" />
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-sm rounded-3xl border border-ink-200/80 bg-white/90 p-7 shadow-lift backdrop-blur-xl dark:border-ink-800 dark:bg-ink-900/90"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-brand text-white shadow-glow">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-ink-900 dark:text-white">
              Saral<span className="text-gradient">Mailer</span>
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-ink-500 dark:text-ink-400">Admin console</div>
          </div>
        </div>
        <h1 className="mt-6 text-xl font-bold text-ink-900 dark:text-white">Sign in</h1>
        <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">Manage API clients, keys, limits and website checks.</p>
        <div className="mt-5 space-y-3">
          <Field label="Username">
            <Input autoFocus autoComplete="username" value={username} onChange={(e) => setU(e.target.value)} required />
          </Field>
          <Field label="Password">
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setP(e.target.value)} required />
          </Field>
          {code !== null && (
            <Field label="Code from your authenticator app">
              <Input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} required />
            </Field>
          )}
          {err && <ErrorNote text={err} />}
          <Btn type="submit" variant="primary" loading={busy} icon={LogIn} className="w-full py-2.5">
            Sign in
          </Btn>
        </div>
        <p className="mt-5 flex items-center gap-1.5 text-[11px] text-ink-500 dark:text-ink-400">
          <ShieldCheck className="h-3.5 w-3.5 text-success-500" /> Sessions end when you close the tab. Failed sign-ins are rate-limited.
        </p>
      </motion.form>
    </div>
  );
}

/* ───────────────────────── shell ───────────────────────── */

export default function AdminApp() {
  const { dark, toggle } = useTheme();
  const route = useRoute();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [checking, setChecking] = useState(Boolean(session.get()));

  useEffect(() => {
    if (session.get()) {
      api<{ admin: Admin }>('me')
        .then((r) => setAdmin(r.admin))
        .catch(() => session.clear())
        .finally(() => setChecking(false));
    }
    const out = () => setAdmin(null);
    window.addEventListener(LOGOUT_EVENT, out);
    return () => window.removeEventListener(LOGOUT_EVENT, out);
  }, []);

  if (checking) return <Loading />;
  if (!admin) return <Login onDone={setAdmin} />;

  const logout = async () => {
    await api('logout', { method: 'POST' }).catch(() => {});
    session.clear();
    setAdmin(null);
  };

  const [page, arg] = route.split('/');
  const nav = NAV.filter((x) => !x.owner || admin.role === 'owner');
  const canWrite = admin.role !== 'viewer';
  const active = page === 'client' ? 'clients' : page;

  let body;
  switch (page) {
    case 'users':
      body = <WebUsers canWrite={canWrite} />;
      break;
    case 'checks':
      body = <Checks canWrite={canWrite} />;
      break;
    case 'clients':
      body = <Clients canWrite={canWrite} />;
      break;
    case 'client':
      body = <ClientDetail id={Number(arg)} canWrite={canWrite} />;
      break;
    case 'settings':
      body = <Settings canWrite={canWrite} />;
      break;
    case 'mail':
      body = admin.role === 'owner' ? <CodeMail /> : <Overview />;
      break;
    case 'pay':
      body = admin.role === 'owner' ? <Payments /> : <Overview />;
      break;
    case 'admins':
      body = admin.role === 'owner' ? <Admins me={admin} /> : <Overview />;
      break;
    case 'audit':
      body = <Audit />;
      break;
    case 'account':
      body = <Account admin={admin} />;
      break;
    default:
      body = <Overview />;
  }

  return (
    <div className="min-h-screen bg-ink-50 dark:bg-ink-950 lg:flex">
      {/* sidebar */}
      <aside className="sticky top-0 z-30 border-b border-ink-200/80 bg-white/90 backdrop-blur-xl dark:border-ink-800 dark:bg-ink-900/90 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-2 px-4 py-3 lg:px-5 lg:py-5">
          <a href="#/overview" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-brand text-white shadow-glow">
              <Mail className="h-[18px] w-[18px]" />
            </span>
            <span>
              <span className="block text-base font-extrabold leading-tight tracking-tight text-ink-900 dark:text-white">
                Saral<span className="text-gradient">Mailer</span>
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-ink-500 dark:text-ink-400">Admin console</span>
            </span>
          </a>
          <div className="flex items-center gap-1 lg:hidden">
            <Btn variant="ghost" size="sm" onClick={toggle} aria-label="Toggle theme" icon={dark ? Sun : Moon} />
            <Btn variant="ghost" size="sm" onClick={logout} icon={LogOut}>
              Sign out
            </Btn>
          </div>
        </div>
        <nav className="grid grid-cols-4 gap-1 px-3 pb-3 sm:flex sm:flex-wrap lg:flex-col lg:flex-nowrap lg:pb-0" aria-label="Admin">
          {nav.map((x) => {
            const on = active === x.id;
            return (
              <a
                key={x.id}
                href={`#/${x.id}`}
                aria-current={on ? 'page' : undefined}
                className={`relative flex min-w-0 shrink-0 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-center text-[10px] leading-tight font-semibold transition-colors sm:flex-row sm:gap-2.5 sm:px-3 sm:py-2 sm:text-left sm:text-sm ${
                  on ? 'text-ink-900 dark:text-white' : 'text-ink-500 hover:bg-ink-100 hover:text-ink-800 dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-100'
                }`}
              >
                {on && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl bg-brand-50 ring-1 ring-brand-200 dark:bg-brand-950/60 dark:ring-brand-900" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                <x.icon className={`relative h-4 w-4 ${on ? 'text-brand-600 dark:text-brand-400' : ''}`} />
                <span className="relative whitespace-nowrap">{x.label}</span>
              </a>
            );
          })}
        </nav>
        <div className="absolute inset-x-3 bottom-4 hidden space-y-2 lg:block">
          <a
            href={import.meta.env.BASE_URL}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-ink-500 hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-ink-800"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Open website
          </a>
          <div className="flex items-center gap-2.5 rounded-2xl border border-ink-200/80 p-2.5 dark:border-ink-800">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-brand text-sm font-bold uppercase text-white">{admin.username.slice(0, 2)}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold text-ink-900 dark:text-white">{admin.name || admin.username}</div>
              <Badge tone={admin.role === 'viewer' ? 'ink' : 'brand'}>{admin.role}</Badge>
            </div>
            <button onClick={toggle} aria-label="Toggle theme" className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 dark:hover:bg-ink-800">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button onClick={logout} aria-label="Sign out" className="rounded-lg p-1.5 text-ink-500 hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-900/30">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* content */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Suspense fallback={<Loading />}>
          <motion.div key={route} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            {body}
          </motion.div>
        </Suspense>
        {!canWrite && (
          <div className="fixed bottom-4 right-4 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white shadow-lift dark:bg-white dark:text-ink-900">
            <SettingsIcon className="mr-1 inline h-3 w-3" /> Read-only access
          </div>
        )}
      </main>
    </div>
  );
}
