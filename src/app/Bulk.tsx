import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Download, FileUp, ListChecks, Square } from 'lucide-react';
import { Badge, Btn, Card, Empty, ErrorNote, Loading, PageHead } from '@/admin/ui';
import { inputCls, label, num, when } from '@/admin/lib';
import { api, downloadResults, uploadList, type Job, type User } from './api';

const TONE: Record<string, 'success' | 'brand' | 'warning' | 'danger'> = { completed: 'success', processing: 'brand', cancelled: 'warning', failed: 'danger' };

export default function Bulk({ user }: { user: User }) {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const running = !!jobs?.some((j) => j.status === 'processing');

  const load = useCallback(async () => {
    const r = await api<{ jobs: Job[] }>('jobs');
    setJobs(r.jobs);
  }, []);
  useEffect(() => {
    load().catch((e: Error) => (setErr(e.message), setJobs([])));
  }, [load]);
  // while a list is being checked, its progress is asked for every few seconds
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => load().catch(() => {}), 4000);
    return () => window.clearInterval(t);
  }, [running, load]);

  const act = async (fn: () => Promise<unknown>) => {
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
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const emails = text.split(/[\s,;]+/).filter(Boolean);
    if (!file && !emails.length) return setErr('Choose a file or paste some addresses.');
    act(async () => {
      if (file) await uploadList(file);
      else await api('bulk', { body: { emails, name: 'Pasted list' } });
      setFile(null);
      setText('');
      await load();
    });
  };

  return (
    <>
      <PageHead title="Check a list" sub={`Upload a CSV or text file, or paste addresses: up to ${num(user.max_per_upload)} at a time.`} />
      <Card>
        <form onSubmit={submit} className="grid gap-4 lg:grid-cols-2">
          <button
            type="button"
            onClick={() => picker.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              setFile(e.dataTransfer.files[0] ?? null);
            }}
            className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink-200 p-4 text-center text-sm text-ink-500 transition hover:border-brand-400 hover:bg-brand-50/40 dark:border-ink-700 dark:text-ink-400 dark:hover:bg-brand-950/30"
          >
            <FileUp className="h-7 w-7 text-brand-500" />
            {file ? <b className="break-all text-ink-900 dark:text-white">{file.name}</b> : <span>Drop a .csv or .txt file here, or click to choose</span>}
          </button>
          <input ref={picker} type="file" accept=".csv,.txt" className="hidden" aria-label="List file" onChange={(e) => (setFile(e.target.files?.[0] ?? null), (e.target.value = ''))} />
          <textarea aria-label="Paste addresses" placeholder={'or paste addresses, one per line\nname@company.com'} value={text} onChange={(e) => setText(e.target.value)} disabled={!!file} className={`${inputCls} min-h-36 font-mono text-xs disabled:opacity-50`} />
          <div className="lg:col-span-2">
            {err && <div className="mb-3"><ErrorNote text={err} /></div>}
            <Btn type="submit" variant="primary" icon={ListChecks} loading={busy} disabled={user.remaining < 1} className="px-6 py-2.5">
              Check this list
            </Btn>
            <span className="ml-3 text-xs text-ink-500 dark:text-ink-400">{num(user.remaining)} checks left today. Repeated addresses are counted once.</span>
          </div>
        </form>
      </Card>

      <Card title="Your lists" className="mt-5" pad={false}>
        {jobs === null ? (
          <Loading />
        ) : jobs.length === 0 ? (
          <Empty text="No lists yet." />
        ) : (
          <ul className="divide-y divide-ink-100 dark:divide-ink-800">
            {jobs.map((j) => (
              <li key={j.id} className="space-y-2 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="break-all text-sm font-semibold text-ink-900 dark:text-white">{j.name || 'List'}</div>
                    <div className="text-xs text-ink-500 dark:text-ink-400">{when(j.created_at)} · {num(j.total)} addresses</div>
                  </div>
                  <Badge tone={TONE[j.status] ?? 'ink'}>{label(j.status)}</Badge>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800" role="progressbar" aria-valuenow={j.percent} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500 transition-all" style={{ width: `${j.percent}%` }} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-ink-500 dark:text-ink-400">
                    {num(j.processed)} of {num(j.total)} checked · <b className="text-success-600">{num(j.valid)} valid</b> · <b className="text-danger-600">{num(j.invalid)} not valid</b>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {j.status === 'processing' ? (
                      <Btn size="sm" variant="danger" icon={Square} onClick={() => act(async () => (await api('cancel', { body: { id: j.id } }), await load()))}>
                        Stop
                      </Btn>
                    ) : (
                      (['', 'valid', 'invalid'] as const).map((f) => (
                        <Btn key={f} size="sm" icon={Download} onClick={() => act(() => downloadResults(j.id, f, j.name ?? 'list'))}>
                          {f === '' ? 'All' : f === 'valid' ? 'Valid' : 'Not valid'}
                        </Btn>
                      ))
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
