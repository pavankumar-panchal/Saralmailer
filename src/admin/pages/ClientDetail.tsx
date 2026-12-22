import { useEffect, useState } from 'react';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, KeyRound, Pause, Play, Plus, RotateCcw, Save, Trash2, XOctagon } from 'lucide-react';
import { useIsDark } from '@/hooks/useFx';
import { api, type ApiKey, type Client, type Job, type Limits } from '../api';
import { LIMIT_FIELDS, PLAN_PRESETS } from '../plans';
import { Badge, Btn, Card, Empty, ErrorNote, Field, Input, KeyReveal, Loading, Modal, PageHead, StatusBadge } from '../ui';
import { go, inputCls, label, n, num, shortDay, ago, useLoad, when, fillDays } from '../lib';
import { UsageBar } from './Clients';

type Detail = { client: Client; keys: ApiKey[]; usage: { day: string; requests: string; emails: string; errors: string; rate_limited: string }[]; jobs: Job[] };

export default function ClientDetail({ id, canWrite }: { id: number; canWrite: boolean }) {
  const { data, error, loading, reload } = useLoad(() => api<Detail>('client', { query: { id } }), [id]);
  const [form, setForm] = useState<(Limits & { name: string; contact_email: string; notes: string; plan: string }) | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [keyOpen, setKeyOpen] = useState(false);
  const [keyLabel, setKeyLabel] = useState('');
  const dark = useIsDark();

  useEffect(() => {
    if (!data) return;
    const c = data.client;
    setForm({
      name: c.name,
      contact_email: c.contact_email ?? '',
      notes: c.notes ?? '',
      plan: c.plan ?? 'custom',
      rate_limit_per_min: c.rate_limit_per_min,
      daily_quota: c.daily_quota,
      max_emails_per_bulk: c.max_emails_per_bulk,
      max_active_bulk: c.max_active_bulk,
      max_pending_single: c.max_pending_single,
    });
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error || !data || !form) return error ? <ErrorNote text={error} /> : <Loading />;
  const c = data.client;

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setSaving(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: ok });
      reload();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const put = (body: object) => api('client', { method: 'PUT', query: { id }, body });

  const createKey = async () => {
    try {
      const r = await api<{ key: string }>('keys', { method: 'POST', query: { client_id: id }, body: { label: keyLabel } });
      setNewKey(r.key);
      reload();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
      setKeyOpen(false);
    }
  };

  return (
    <>
      <button onClick={() => go('clients')} className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-brand-600">
        <ArrowLeft className="h-3.5 w-3.5" /> All clients
      </button>
      <PageHead
        title={c.name}
        sub={`Client #${c.id} · created ${when(c.created_at)}${c.contact_email ? ` · ${c.contact_email}` : ''}`}
        actions={
          <>
            <StatusBadge s={c.status} />
            {c.plan && <Badge tone="brand">{label(c.plan)}</Badge>}
            {canWrite && c.status !== 'removed' && (
              <>
                <Btn size="sm" icon={RotateCcw} loading={saving} onClick={() => run(() => put({ reset_today: true }), "Today's usage reset to 0.")}>
                  Reset today
                </Btn>
                <Btn
                  size="sm"
                  variant="danger"
                  icon={XOctagon}
                  onClick={() =>
                    prompt(`Remove ${c.name}? All its keys stop working and running jobs are cancelled. Results are kept.\n\nType the client name to confirm:`) === c.name &&
                    run(() => api('client', { method: 'DELETE', query: { id } }), 'Client removed.')
                  }
                >
                  Remove
                </Btn>
                {c.status === 'active' ? (
                  <Btn size="sm" variant="danger" icon={Pause} onClick={() => confirm(`Suspend ${c.name}? Their API calls will be refused until you activate them again.`) && run(() => put({ status: 'suspended' }), 'Client suspended.')}>
                    Suspend
                  </Btn>
                ) : (
                  <Btn size="sm" variant="primary" icon={Play} onClick={() => run(() => put({ status: 'active' }), 'Client activated.')}>
                    Activate
                  </Btn>
                )}
              </>
            )}
          </>
        }
      />
      {msg && (
        <div className={`mb-4 rounded-xl px-3.5 py-2.5 text-sm ${msg.ok ? 'bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300' : 'bg-danger-50 text-danger-700 dark:bg-danger-900/30 dark:text-danger-300'}`} role="status">
          {msg.text}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        <Card title="Plan & limits" className="xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center gap-4">
            <div className="flex-1">
              <div className="text-xs font-semibold text-ink-500">Used today</div>
              <UsageBar used={n(c.used_today)} quota={c.daily_quota} />
            </div>
          </div>
          <fieldset disabled={!canWrite} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {PLAN_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setForm({ ...form, ...p.limits, plan: p.id })}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${form.plan === p.id ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300' : 'border-ink-200 text-ink-600 hover:border-brand-300 dark:border-ink-700 dark:text-ink-300'}`}
                >
                  {p.name} · {p.note}
                </button>
              ))}
              <span className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${form.plan === 'custom' ? 'border-brand-500 text-brand-700 dark:text-brand-300' : 'border-transparent text-ink-400'}`}>Custom</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {LIMIT_FIELDS.map((f) => (
                <Field key={f.key} label={f.label} hint={f.hint}>
                  <Input type="number" min={1} max={f.max} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: Number(e.target.value), plan: 'custom' })} />
                </Field>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name">
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Contact email">
                <Input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
              </Field>
            </div>
            <Field label="Notes">
              <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={`${inputCls} resize-none`} />
            </Field>
            {canWrite && (
              <div className="flex justify-end">
                <Btn variant="primary" icon={Save} loading={saving} onClick={() => run(() => put(form), 'Changes saved — they apply to the next API call.')}>
                  Save changes
                </Btn>
              </div>
            )}
          </fieldset>
        </Card>

        <Card
          title="API keys"
          pad={false}
          action={
            canWrite &&
            c.status !== 'removed' && (
              <Btn size="sm" icon={Plus} onClick={() => (setKeyLabel(''), setNewKey(null), setKeyOpen(true))}>
                New key
              </Btn>
            )
          }
        >
          {data.keys.length === 0 ? (
            <Empty text="No keys yet." icon={KeyRound} />
          ) : (
            <ul className="divide-y divide-ink-100 dark:divide-ink-800">
              {data.keys.map((k) => (
                <li key={k.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-xs text-ink-900 dark:text-white">{k.key_prefix}…</code>
                      <StatusBadge s={k.status} />
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-500">
                      {k.label || 'no label'} · used {ago(k.last_used_at)}
                    </div>
                  </div>
                  {canWrite && k.status === 'active' && (
                    <Btn
                      size="sm"
                      variant="danger"
                      icon={Trash2}
                      onClick={() =>
                        confirm(`Revoke key ${k.key_prefix}…? Anything using it stops working immediately.`) &&
                        run(() => api('keys', { method: 'DELETE', query: { id: k.id } }), 'Key revoked.')
                      }
                    >
                      Revoke
                    </Btn>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card title="Usage · last 30 days" className="xl:col-span-2">
          {data.usage.length === 0 ? (
            <Empty text="No API calls in the last 30 days." />
          ) : (
            <div className="h-60">
              <ResponsiveContainer>
                <ComposedChart data={fillDays(data.usage, 30, { requests: '0', emails: '0', errors: '0', rate_limited: '0' }).map((u) => ({ day: u.day, Emails: n(u.emails), Requests: n(u.requests), 'Rate-limited': n(u.rate_limited) }))}>
                  <CartesianGrid stroke={dark ? '#1e293b' : '#eef2f7'} vertical={false} />
                  <XAxis dataKey="day" tickFormatter={shortDay} stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} width={44} />
                  <Tooltip
                    labelFormatter={(l) => shortDay(String(l))}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12, background: dark ? '#0f172a' : '#fff' }}
                  />
                  <Bar dataKey="Emails" fill="#8b5cf6" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Line dataKey="Requests" stroke="#3186fc" strokeWidth={2} dot={false} />
                  <Line dataKey="Rate-limited" stroke="#f59e0b" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card title="Recent jobs" pad={false}>
          {data.jobs.length === 0 ? (
            <Empty text="No jobs yet." />
          ) : (
            <ul className="divide-y divide-ink-100 dark:divide-ink-800">
              {data.jobs.map((j) => (
                <li key={j.public_id} className="px-5 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <code className="truncate font-mono text-ink-700 dark:text-ink-200">{j.public_id}</code>
                    <Badge tone={j.status === 'completed' ? 'success' : j.status === 'processing' ? 'brand' : 'danger'}>{j.status}</Badge>
                  </div>
                  <div className="mt-0.5 text-ink-500">
                    {j.kind} · {num(j.done)}/{num(j.total)} · {num(j.valid)} valid · {when(j.created_at)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Modal open={keyOpen} onClose={() => setKeyOpen(false)} title={newKey ? 'New key created' : `New key for ${c.name}`}>
        {newKey ? (
          <div className="space-y-4">
            <KeyReveal value={newKey} />
            <div className="flex justify-end">
              <Btn variant="primary" onClick={() => setKeyOpen(false)}>
                Done
              </Btn>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="Label" hint="Where this key will be used, e.g. “production website”.">
              <Input value={keyLabel} onChange={(e) => setKeyLabel(e.target.value)} maxLength={80} autoFocus />
            </Field>
            <div className="flex justify-end gap-2">
              <Btn onClick={() => setKeyOpen(false)}>Cancel</Btn>
              <Btn variant="primary" icon={KeyRound} onClick={createKey}>
                Create key
              </Btn>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
