import { useState, type FormEvent } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { api, type Admin } from '../api';
import { Badge, Btn, Card, ErrorNote, Field, Input, PageHead } from '../ui';
import { useLoad } from '../lib';

/** Two-step sign-in: a code from an authenticator app is asked for after the password. */
function TwoStep() {
  const { data, error, reload } = useLoad(() => api<{ admin: Admin }>('me'), []);
  const [password, setPassword] = useState('');
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const on = !!data?.admin.two_step;

  const run = async (body: Record<string, string>, done: (r: { secret: string; uri: string }) => void) => {
    setMsg(null);
    try {
      done(await api('totp', { method: 'POST', body }));
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (setup) {
      run({ action: 'confirm', code }, () => (setSetup(null), setCode(''), setMsg({ ok: true, text: 'Two-step sign-in is on.' }), reload()));
    } else if (on) {
      run({ action: 'off', password }, () => (setPassword(''), setMsg({ ok: true, text: 'Two-step sign-in is off.' }), reload()));
    } else {
      run({ action: 'start', password }, (r) => (setPassword(''), setSetup(r)));
    }
  };

  return (
    <Card title="Two-step sign-in">
      {error && <ErrorNote text={error} />}
      <p className="mb-3 text-sm text-ink-500 dark:text-ink-400">
        {on ? 'On: signing in also asks for a code from your authenticator app.' : 'Off. Turn it on so a stolen password is not enough to sign in.'}
      </p>
      <form onSubmit={submit} className="space-y-3">
        {setup ? (
          <>
            <p className="text-sm text-ink-600 dark:text-ink-300">In Google or Microsoft Authenticator choose “Enter a setup key”, type this key, then enter the code it shows.</p>
            <code className="block break-all rounded-lg bg-ink-100 px-3 py-2 font-mono text-sm text-ink-900 dark:bg-ink-950 dark:text-white">{setup.secret.match(/.{1,4}/g)?.join(' ')}</code>
            <a href={setup.uri} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">On a phone: open in the authenticator app</a>
            <Field label="Code">
              <Input inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} required />
            </Field>
          </>
        ) : (
          <Field label="Your password">
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
        )}
        {msg && (msg.ok ? <div role="status" className="rounded-xl bg-success-50 px-3.5 py-2.5 text-sm text-success-700 dark:bg-success-900/30 dark:text-success-300">{msg.text}</div> : <ErrorNote text={msg.text} />)}
        <div className="flex justify-end">
          <Btn type="submit" variant={on ? 'danger' : 'primary'} icon={ShieldCheck}>
            {setup ? 'Confirm code' : on ? 'Turn off' : 'Turn on'}
          </Btn>
        </div>
      </form>
    </Card>
  );
}

export default function Account({ admin }: { admin: Admin }) {
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (next !== again) return setMsg({ ok: false, text: 'The new passwords do not match.' });
    setBusy(true);
    setMsg(null);
    try {
      await api('password', { method: 'POST', body: { current: cur, next } });
      setMsg({ ok: true, text: 'Password changed. Other sessions were signed out.' });
      setCur('');
      setNext('');
      setAgain('');
    } catch (e2) {
      setMsg({ ok: false, text: (e2 as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="My account" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Profile">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-500">Username</dt>
              <dd className="font-semibold text-ink-900 dark:text-white">@{admin.username}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">Name</dt>
              <dd className="font-semibold text-ink-900 dark:text-white">{admin.name || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-500">Role</dt>
              <dd>
                <Badge tone="brand">{admin.role}</Badge>
              </dd>
            </div>
          </dl>
        </Card>
        <TwoStep />
        <Card title="Change password">
          <form onSubmit={submit} className="space-y-3">
            <Field label="Current password">
              <Input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required />
            </Field>
            <Field label="New password" hint="At least 10 characters.">
              <Input type="password" autoComplete="new-password" minLength={10} value={next} onChange={(e) => setNext(e.target.value)} required />
            </Field>
            <Field label="New password again">
              <Input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />
            </Field>
            {msg && (msg.ok ? <div className="rounded-xl bg-success-50 px-3.5 py-2.5 text-sm text-success-700 dark:bg-success-900/30 dark:text-success-300">{msg.text}</div> : <ErrorNote text={msg.text} />)}
            <div className="flex justify-end">
              <Btn type="submit" variant="primary" icon={KeyRound} loading={busy}>
                Change password
              </Btn>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
