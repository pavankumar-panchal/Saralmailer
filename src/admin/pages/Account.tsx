import { useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { api, type Admin } from '../api';
import { Badge, Btn, Card, ErrorNote, Field, Input, PageHead } from '../ui';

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
