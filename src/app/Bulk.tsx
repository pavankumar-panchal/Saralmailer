import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ClipboardPaste, Download, FileSpreadsheet, FileUp, Info, ListChecks, Loader2, Square } from 'lucide-react';
import { Badge, Btn, Empty, ErrorNote, Loading } from '@/admin/ui';
import { inputCls, label, num, when } from '@/admin/lib';
import { api, downloadResults, uploadList, type Job, type Submitted, type User } from './api';
import { Headline, Panel, PanelTitle } from './ui';
import { bigButton } from './style';

const TONE: Record<string, 'success' | 'brand' | 'warning' | 'danger'> = { completed: 'success', processing: 'brand', cancelled: 'warning', failed: 'danger' };

export default function Bulk({ user }: { user: User }) {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cut, setCut] = useState<Submitted | null>(null); // the last list, when only part of it fitted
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
      setCut(null);
      const sent = file ? await uploadList(file) : await api<Submitted>('bulk', { body: { emails, name: 'Pasted list' } });
      if (sent.skipped > 0) setCut(sent);
      setFile(null);
      setText('');
      await load();
    });
  };

  return (
    <>
      <Headline title="Check a whole list." accent="Keep only what delivers." sub={user.remaining < 1 ? 'You have used today’s checks. Come back tomorrow, or choose a higher plan.' : `Upload a CSV or text file, or paste addresses. Up to ${num(Math.min(user.remaining, user.max_per_upload))} are checked now; a longer list is checked from the top.`} />
      <form onSubmit={submit}>
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel className="h-full p-6">
            <PanelTitle icon={FileUp} sub=".csv or .txt, one address per row">Upload a file</PanelTitle>
            <button
              type="button"
              onClick={() => picker.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                setFile(e.dataTransfer.files[0] ?? null);
              }}
              className="mt-4 flex h-44 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-ink-200 p-4 text-center text-sm text-ink-500 transition hover:border-brand-400 hover:bg-brand-50/50 dark:border-ink-700 dark:text-ink-400 dark:hover:bg-brand-950/30"
            >
              <FileSpreadsheet className="h-10 w-10 text-brand-500" />
              {file ? (
                <b className="break-all text-ink-900 dark:text-white">{file.name}</b>
              ) : (
                <span>
                  Drop your file here, or <b className="text-brand-600 dark:text-brand-400">browse</b>
                </span>
              )}
            </button>
            {file && (
              <button type="button" onClick={() => setFile(null)} className="mt-2 text-xs font-semibold text-ink-500 hover:text-danger-600 dark:text-ink-400">
                Remove file
              </button>
            )}
            <input ref={picker} type="file" accept=".csv,.txt" className="hidden" aria-label="List file" onChange={(e) => (setFile(e.target.files?.[0] ?? null), (e.target.value = ''))} />
          </Panel>
          <Panel className="h-full p-6">
            <PanelTitle icon={ClipboardPaste} sub="One per line, or separated by commas">Or paste addresses</PanelTitle>
            <textarea aria-label="Paste addresses" placeholder={'name@company.com\nsales@example.in'} value={text} onChange={(e) => setText(e.target.value)} disabled={!!file} className={`${inputCls} mt-4 h-44 resize-none rounded-2xl font-mono text-xs disabled:opacity-50`} />
          </Panel>
        </div>
        {err && <div className="mt-4"><ErrorNote text={err} /></div>}
        {cut && (
          <div role="status" className="mt-4 flex items-start gap-2 rounded-2xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/30 dark:text-warning-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Checking the first <b>{num(cut.total)}</b> of {num(cut.in_list)} addresses. <b>{num(cut.skipped)}</b> were left out because of your limit; they were not counted.
              <a href="#/plans" className="font-semibold underline">Choose a higher plan</a>, or upload the rest another day.
            </span>
          </div>
        )}
        <div className="mt-5 flex flex-col items-center gap-2">
          <button type="submit" disabled={busy || user.remaining < 1} className={bigButton}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListChecks className="h-4 w-4" />}
            Check this list
          </button>
          <span className="text-xs text-ink-500 dark:text-ink-400">{num(user.remaining)} checks left today. Repeated addresses are counted once.</span>
        </div>
      </form>

      <Panel className="mt-8 overflow-hidden">
        <div className="border-b border-ink-200/70 px-6 py-4 text-base font-bold text-ink-900 dark:border-ink-800 dark:text-white">Your lists</div>
        {jobs === null ? (
          <Loading />
        ) : jobs.length === 0 ? (
          <Empty text="No lists yet. Your results will be kept here to download." />
        ) : (
          <ul className="divide-y divide-ink-200/60 dark:divide-ink-800">
            {jobs.map((j) => (
              <li key={j.id} className="space-y-3 px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="break-all text-sm font-semibold text-ink-900 dark:text-white">{j.name || 'List'}</div>
                    <div className="text-xs text-ink-500 dark:text-ink-400">{when(j.created_at)} · {num(j.total)} addresses</div>
                  </div>
                  <Badge tone={TONE[j.status] ?? 'ink'}>{label(j.status)}</Badge>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ink-200/70 dark:bg-ink-800" role="progressbar" aria-valuenow={j.percent} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-500 via-accent-500 to-cyan-400 transition-all duration-700" style={{ width: `${j.percent}%` }} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500 dark:text-ink-400">
                    <span className="tabular-nums">{num(j.processed)} of {num(j.total)} checked</span>
                    <Badge tone="success">{num(j.valid)} valid</Badge>
                    <Badge tone="danger">{num(j.invalid)} not valid</Badge>
                  </div>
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
      </Panel>
    </>
  );
}
