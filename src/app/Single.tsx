import { useState, type FormEvent } from 'react';
import { CircleCheck, CircleX, Search } from 'lucide-react';
import { Btn, Card, Empty, ErrorNote, Input, PageHead, StatusBadge } from '@/admin/ui';
import { label } from '@/admin/lib';
import { api, type Result } from './api';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Single({ limit }: { limit: boolean }) {
  const [email, setEmail] = useState('');
  const [rows, setRows] = useState<Result[]>([]); // this visit's checks, newest first
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      let r = await api<Result & { retry_after?: number }>('validate', { body: { email: email.trim() } });
      // a slow mail server: ask again for the same check (it is not counted twice)
      for (let i = 0; i < 15 && r.status === 'processing'; i++) {
        await wait((r.retry_after ?? 2) * 1000);
        r = await api('check', { query: { id: r.id } });
      }
      if (r.status === 'processing') throw new Error('This mail server is very slow. Try the address again in a minute.');
      setRows((x) => [r, ...x].slice(0, 20));
      setEmail('');
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const top = rows[0];
  return (
    <>
      <PageHead title="Check one email" sub="See whether a mailbox can receive mail before you write to it." />
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <Input type="text" inputMode="email" aria-label="Email address" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={150} className="py-3" />
          <Btn type="submit" variant="primary" icon={Search} loading={busy} disabled={limit} className="shrink-0 px-6 py-3">
            Check
          </Btn>
        </form>
        {err && <div className="mt-3"><ErrorNote text={err} /></div>}
        {top && (
          <div role="status" className={`mt-4 flex items-start gap-3 rounded-2xl border p-4 ${top.result === 'valid' ? 'border-success-200 bg-success-50 dark:border-success-800 dark:bg-success-900/20' : 'border-danger-200 bg-danger-50 dark:border-danger-800 dark:bg-danger-900/20'}`}>
            {top.result === 'valid' ? <CircleCheck className="h-7 w-7 shrink-0 text-success-600" /> : <CircleX className="h-7 w-7 shrink-0 text-danger-600" />}
            <div className="min-w-0">
              <div className="break-all font-mono text-sm font-semibold text-ink-900 dark:text-white">{top.email}</div>
              <div className="mt-1 text-sm text-ink-700 dark:text-ink-200">
                <b>{top.result === 'valid' ? 'Valid' : 'Not valid'}</b>
                {top.sub_status ? ` · ${label(top.sub_status)}` : ''}
                {top.confidence != null ? ` · ${top.confidence}% confidence` : ''}
              </div>
              {top.did_you_mean && <div className="mt-1 text-sm text-ink-700 dark:text-ink-200">Did you mean <b>{top.did_you_mean}</b>?</div>}
            </div>
          </div>
        )}
      </Card>

      <Card title="Checked just now" className="mt-5" pad={false}>
        {rows.length === 0 ? (
          <Empty text="Your results appear here." />
        ) : (
          <ul className="divide-y divide-ink-100 dark:divide-ink-800">
            {rows.map((r) => (
              <li key={`${r.id}-${r.email}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <span className="min-w-0 break-all font-mono text-xs text-ink-900 dark:text-white">{r.email}</span>
                <StatusBadge s={r.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
