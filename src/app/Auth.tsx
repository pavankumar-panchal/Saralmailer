import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { KeyRound, ListChecks, LogIn, ShieldCheck, UserPlus, Zap } from 'lucide-react';
import { Btn, ErrorNote, Field, Input } from '@/admin/ui';
import { api, session, type User } from './api';
import { Backdrop, Brand } from './ui';

type Mode = 'login' | 'signup' | 'forgot';

const POINTS = [
  { icon: ListChecks, title: 'Single and bulk checks', text: 'One address in seconds, or a whole CSV with results to download.' },
  { icon: Zap, title: '100 free checks a day', text: 'No card needed. Ask us when you need more.' },
  { icon: KeyRound, title: 'Your own API key', text: 'Check addresses from your own software on the same limit.' },
];

const TITLES: Record<Mode, [string, string]> = {
  login: ['Sign in', 'Check single emails and whole lists.'],
  signup: ['Create your free account', '100 email checks every day. No card needed.'],
  forgot: ['Set a new password', 'We email you a code to confirm it is you.'],
};

export default function Auth({ mode, onDone }: { mode: Mode; onDone: (u: User) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [website, setWebsite] = useState(''); // a trap for scripts: no person sees this field
  const [asked, setAsked] = useState(false); // a code was mailed: the next step takes it
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [title, sub] = asked ? ['Enter your code', `We sent a 6-digit code to ${email}. It works for 10 minutes; check spam too.`] : TITLES[mode];

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const enter = (r: { token: string; user: User }) => {
    session.set(r.token);
    window.location.hash = '/check';
    onDone(r.user);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (mode === 'login') return enter(await api('login', { body: { email, password, website } }));
      if (!asked) {
        await api(mode === 'signup' ? 'signup' : 'forgot', { body: mode === 'signup' ? { name, email, password, website } : { email, website } });
        setAsked(true);
        return;
      }
      enter(await api(mode === 'signup' ? 'verify' : 'reset', { body: mode === 'signup' ? { email, code } : { email, code, password } }));
    });
  };

  const link = 'font-semibold text-brand-600 hover:underline dark:text-brand-400';
  return (
    <div className="relative flex min-h-screen items-center overflow-hidden bg-ink-50 px-4 py-10 dark:bg-ink-950">
      <Backdrop full />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="hidden lg:block">
          <Brand />
          <h2 className="mt-8 text-4xl font-extrabold leading-[1.15] xl:text-[2.75rem] tracking-tight text-ink-900 dark:text-white">
            Clean your email lists.
            <span className="block text-gradient-flow">Protect your sender reputation.</span>
          </h2>
          <ul className="mt-10 space-y-4">
            {POINTS.map((p) => (
              <li key={p.title} className="glass-card flex max-w-md items-center gap-4 rounded-2xl px-4 py-3.5 shadow-soft">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 text-white shadow-glow">
                  <p.icon className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-bold text-ink-900 dark:text-white">{p.title}</div>
                  <div className="text-xs leading-relaxed text-ink-500 dark:text-ink-400">{p.text}</div>
                </div>
              </li>
            ))}
          </ul>
        </motion.div>
        <motion.form
          onSubmit={submit}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-beam mx-auto w-full max-w-md rounded-3xl border border-ink-200/80 bg-white/90 p-7 shadow-lift backdrop-blur-xl dark:border-ink-800 dark:bg-ink-900/90 sm:p-9"
        >
          <div className="lg:hidden">
            <Brand />
          </div>
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-ink-900 dark:text-white lg:mt-0">{title}</h1>
        <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{sub}</p>

        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </div>
        <div className="mt-5 space-y-3">
          {asked ? (
            <>
              <Field label="6-digit code">
                <Input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required />
              </Field>
              {mode === 'forgot' && (
                <Field label="New password" hint="At least 8 characters">
                  <Input type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
                </Field>
              )}
            </>
          ) : (
            <>
              {mode === 'signup' && (
                <Field label="Your name">
                  <Input autoFocus autoComplete="name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} required />
                </Field>
              )}
              <Field label="Email">
                <Input type="email" autoFocus={mode !== 'signup'} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </Field>
              {mode !== 'forgot' && (
                <Field label="Password" hint={mode === 'signup' ? 'At least 8 characters' : undefined}>
                  <Input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={mode === 'signup' ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} required />
                </Field>
              )}
            </>
          )}
          {err && <ErrorNote text={err} />}
          <Btn type="submit" variant="primary" loading={busy} icon={mode === 'login' ? LogIn : UserPlus} className="w-full py-2.5">
            {asked ? 'Confirm' : mode === 'login' ? 'Sign in' : 'Email me a code'}
          </Btn>
        </div>

        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-ink-500 dark:text-ink-400">
          {asked ? (
            <button type="button" className={link} onClick={() => { setAsked(false); setCode(''); setErr(null); }}>
              Start again
            </button>
          ) : mode === 'login' ? (
            <>
              <a className={link} href="#/signup">Create a free account</a>
              <a className={link} href="#/forgot">Forgot password?</a>
            </>
          ) : (
            <a className={link} href="#/login">Back to sign in</a>
          )}
        </div>
        <p className="mt-5 flex items-center gap-1.5 text-[11px] text-ink-500 dark:text-ink-400">
          <ShieldCheck className="h-3.5 w-3.5 text-success-500" /> Your lists are never shown to other users.
        </p>
        </motion.form>
      </div>
    </div>
  );
}
