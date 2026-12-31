import { useEffect, useState } from 'react';
import { Ban, CheckCircle2, Plus, Save, X } from 'lucide-react';
import { api, type Settings as S } from '../api';
import { Btn, Card, ErrorNote, Field, Input, Loading, PageHead, Toggle } from '../ui';
import { useLoad } from '../lib';
import CodeMail from './CodeMail';

/** Website (landing page) free-check limits, pause switch and IP block list. */
export default function Settings({ canWrite, isOwner }: { canWrite: boolean; isOwner: boolean }) {
  const { data, error, setData } = useLoad(() => api<S>('settings'), []);
  const [form, setForm] = useState<S | null>(null);
  const [ip, setIp] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setForm(data), [data]);

  if (error) return <ErrorNote text={error} />;
  if (!form) return <Loading />;

  const save = async (patch: Partial<S>) => {
    setBusy(true);
    setMsg(null);
    try {
      const s = await api<S>('settings', { method: 'PUT', body: patch });
      setData(s);
      setMsg({ ok: true, text: 'Saved — the website uses the new settings from the next check.' });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Settings" sub="The live demo on the public website, and the mailbox that sends sign-up codes. Changes apply instantly." />
      {msg && (
        <div className={`mb-4 rounded-xl px-3.5 py-2.5 text-sm ${msg.ok ? 'bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300' : 'bg-danger-50 text-danger-700 dark:bg-danger-900/30 dark:text-danger-300'}`} role="status">
          {msg.text}
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Free live checks">
          <fieldset disabled={!canWrite} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Free checks per visitor per day" hint="Counted per IP; resets at midnight IST. 0 turns free checks off.">
                <Input type="number" min={0} max={1000} value={form.free_per_day} onChange={(e) => setForm({ ...form, free_per_day: Number(e.target.value) })} />
              </Field>
              <Field label="Burst limit per minute" hint="Stops scripts hammering the demo.">
                <Input type="number" min={1} max={600} value={form.per_minute} onChange={(e) => setForm({ ...form, per_minute: Number(e.target.value) })} />
              </Field>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-ink-200 px-4 py-3 dark:border-ink-700">
              <div>
                <div className="text-sm font-semibold text-ink-900 dark:text-white">Pause live checks</div>
                <div className="text-xs text-ink-500 dark:text-ink-400">Visitors see a maintenance message; samples still replay.</div>
              </div>
              <Toggle on={form.paused} onChange={(v) => setForm({ ...form, paused: v })} disabled={!canWrite} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-500 dark:text-ink-400">
                <CheckCircle2 className={`h-4 w-4 ${form.configured ? 'text-success-500' : 'text-danger-500'}`} />
                {form.configured ? 'Connected to the validation API' : 'API address missing in the server settings file'}
              </span>
              {canWrite && (
                <Btn variant="primary" icon={Save} loading={busy} onClick={() => save({ free_per_day: form.free_per_day, per_minute: form.per_minute, paused: form.paused })}>
                  Save
                </Btn>
              )}
            </div>
          </fieldset>
        </Card>

        <Card title={`Blocked IPs (${form.blocked_ips.length})`}>
          <p className="mb-3 text-xs text-ink-500 dark:text-ink-400">Addresses here get “not available from your network” instead of a check. You can also block from the Website checks list.</p>
          {canWrite && (
            <form
              className="mb-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (ip.trim()) save({ blocked_ips: [...form.blocked_ips, ip.trim()] }).then(() => setIp(''));
              }}
            >
              <Input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="e.g. 203.0.113.7" className="font-mono" />
              <Btn type="submit" icon={Plus} loading={busy}>
                Block
              </Btn>
            </form>
          )}
          {form.blocked_ips.length === 0 ? (
            <div className="flex items-center gap-2 py-4 text-sm text-ink-500 dark:text-ink-400">
              <Ban className="h-4 w-4" /> No blocked IPs.
            </div>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {form.blocked_ips.map((x) => (
                <li key={x} className="inline-flex items-center gap-1 rounded-lg bg-danger-50 py-1 pl-2.5 pr-1 font-mono text-xs text-danger-700 dark:bg-danger-900/30 dark:text-danger-300">
                  {x}
                  {canWrite && (
                    <button aria-label={`Unblock ${x}`} onClick={() => save({ blocked_ips: form.blocked_ips.filter((y) => y !== x) })} className="rounded p-0.5 hover:bg-danger-100 dark:hover:bg-danger-900/50">
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      {isOwner && <CodeMail />}
    </>
  );
}
