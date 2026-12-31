import { useEffect, useState } from 'react';
import { CheckCircle2, Save, Send } from 'lucide-react';
import { api } from '../api';
import { Btn, Card, ErrorNote, Field, Input, Loading, PageHead } from '../ui';
import { useLoad } from '../lib';

type Mail = { configured: boolean; host: string; port: number; username: string; from_email: string; from_name: string };

/** The mailbox that sends sign-up and password codes (owner only). The saved password is never sent back to the page. */
export default function CodeMail() {
  const { data, error, setData } = useLoad(() => api<Mail>('mail'), []);
  const [form, setForm] = useState<Mail | null>(null);
  const [password, setPassword] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState<'save' | 'test' | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setForm(data), [data]);

  if (error) return <ErrorNote text={error} />;
  if (!form) return <Loading />;

  const run = async (what: 'save' | 'test', job: () => Promise<string>) => {
    setBusy(what);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await job() });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };
  const set = (patch: Partial<Mail>) => setForm({ ...form, ...patch });

  return (
    <>
      <PageHead title="Code mail (SMTP)" sub="The mailbox that sends sign-up and password codes to users." />
      <Card title="SMTP account" className="max-w-3xl">
      <p className="mb-4 text-xs text-ink-500 dark:text-ink-400">
        New users and password resets get a 6-digit code from this mailbox. Saving signs in to the server to check the details; it sends nothing.
      </p>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run('save', async () => {
            setData(await api<Mail>('mail', { method: 'PUT', body: { ...form, password } }));
            setPassword('');
            return 'Saved. The mail server accepted the sign-in.';
          });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="SMTP server">
            <Input required value={form.host} onChange={(e) => set({ host: e.target.value })} placeholder="mail.example.com" />
          </Field>
          <Field label="Port" hint="465 (SSL) or 587 (STARTTLS).">
            <Input required type="number" min={1} max={65535} value={form.port} onChange={(e) => set({ port: Number(e.target.value) })} />
          </Field>
          <Field label="Username">
            <Input required autoComplete="off" value={form.username} onChange={(e) => set({ username: e.target.value })} />
          </Field>
          <Field label="Password" hint={form.configured ? 'Leave empty to keep the saved one.' : undefined}>
            <Input type="password" autoComplete="new-password" required={!form.configured} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="From address" hint="Empty means the username.">
            <Input type="email" value={form.from_email} onChange={(e) => set({ from_email: e.target.value })} />
          </Field>
          <Field label="From name">
            <Input value={form.from_name} onChange={(e) => set({ from_name: e.target.value })} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-500 dark:text-ink-400">
            <CheckCircle2 className={`h-4 w-4 ${form.configured ? 'text-success-500' : 'text-danger-500'}`} />
            {form.configured ? 'Codes are sent from this mailbox' : 'Not set: nobody can register yet'}
          </span>
          <Btn type="submit" variant="primary" icon={Save} loading={busy === 'save'}>
            Save
          </Btn>
        </div>
      </form>
      {form.configured && (
        <form
          className="mt-4 flex gap-2 border-t border-ink-200 pt-4 dark:border-ink-700"
          onSubmit={(e) => {
            e.preventDefault();
            run('test', async () => {
              await api('mailtest', { method: 'POST', body: { to } });
              return `Test mail sent to ${to}. Check the inbox and spam folder.`;
            });
          }}
        >
          <Input required type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Send a test mail to…" />
          <Btn type="submit" icon={Send} loading={busy === 'test'}>
            Send test
          </Btn>
        </form>
      )}
      {msg && (
        <div className={`mt-4 rounded-xl px-3.5 py-2.5 text-sm ${msg.ok ? 'bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300' : 'bg-danger-50 text-danger-700 dark:bg-danger-900/30 dark:text-danger-300'}`} role="status">
          {msg.text}
        </div>
      )}
    </Card>
    </>
  );
}
