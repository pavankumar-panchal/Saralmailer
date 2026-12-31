import { useState, type FormEvent } from 'react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { api, type Client, type Limits } from '../api';
import { LIMIT_FIELDS, PLAN_PRESETS } from '../plans';
import { Badge, Btn, Card, Empty, ErrorNote, Field, Input, KeyReveal, Loading, Modal, PageHead, StatusBadge } from '../ui';
import { go, inputCls, label, n, num, ago, useLoad, selectCls } from '../lib';

export function UsageBar({ used, quota }: { used: number; quota: number }) {
  const pct = quota > 0 ? Math.min(100, (used / quota) * 100) : 0;
  const tone = pct >= 90 ? 'from-danger-500 to-rose-400' : pct >= 70 ? 'from-warning-500 to-amber-400' : 'from-brand-500 to-accent-500';
  return (
    <div className="min-w-[120px]">
      <div className="flex justify-between text-[11px] tabular-nums text-ink-500 dark:text-ink-400">
        <span>{num(used)}</span>
        <span>{num(quota)}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
        <div className={`h-full rounded-full bg-gradient-to-r ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function NewClient({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [plan, setPlan] = useState('free');
  const [limits, setLimits] = useState<Limits>(PLAN_PRESETS[0].limits);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState<{ key: string; id: number } | null>(null);

  const reset = () => {
    setName('');
    setEmail('');
    setNotes('');
    setPlan('free');
    setLimits(PLAN_PRESETS[0].limits);
    setErr(null);
    setKey(null);
  };
  const close = () => {
    if (key) onCreated();
    reset();
    onClose();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ id: number; key: string }>('clients', { method: 'POST', body: { name, contact_email: email, notes, plan, ...limits } });
      setKey(r);
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title={key ? 'Client created' : 'New API client'} wide>
      {key ? (
        <div className="space-y-4">
          <p className="text-sm text-ink-600 dark:text-ink-300">
            <b>{name}</b> can start calling the API with this key straight away.
          </p>
          <KeyReveal value={key.key} />
          <div className="flex justify-end gap-2">
            <Btn onClick={() => (close(), go(`client/${key.id}`))}>Open client</Btn>
            <Btn variant="primary" onClick={close}>
              Done
            </Btn>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Client / company name">
              <Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} autoFocus />
            </Field>
            <Field label="Contact email">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="optional" />
            </Field>
          </div>
          <div>
            <div className="mb-1.5 text-xs font-semibold text-ink-700 dark:text-ink-300">Plan</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PLAN_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => (setPlan(p.id), setLimits(p.limits))}
                  className={`rounded-xl border px-3 py-2 text-left transition ${plan === p.id ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500 dark:bg-brand-950/50' : 'border-ink-200 hover:border-brand-300 dark:border-ink-700'}`}
                >
                  <span className="block text-sm font-bold text-ink-900 dark:text-white">{p.name}</span>
                  <span className="block text-[11px] text-ink-500">{p.note}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {LIMIT_FIELDS.map((f) => (
              <Field key={f.key} label={f.label} hint={f.hint}>
                <Input
                  type="number"
                  min={1}
                  max={f.max}
                  value={limits[f.key]}
                  onChange={(e) => (setLimits({ ...limits, [f.key]: Number(e.target.value) }), setPlan('custom'))}
                  required
                />
              </Field>
            ))}
          </div>
          <Field label="Notes">
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputCls} resize-none`} placeholder="Order id, payment reference, anything useful" />
          </Field>
          {err && <ErrorNote text={err} />}
          <div className="flex justify-end gap-2">
            <Btn onClick={close}>Cancel</Btn>
            <Btn type="submit" variant="primary" loading={busy} icon={Plus}>
              Create client and key
            </Btn>
          </div>
        </form>
      )}
    </Modal>
  );
}

export default function Clients({ canWrite }: { canWrite: boolean }) {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const { data, error, loading, reload } = useLoad(() => api<{ clients: Client[] }>('clients', { query: { status } }), [status]);
  const rows = (data?.clients ?? []).filter((c) => !q || `${c.name} ${c.contact_email ?? ''}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHead
        title="API clients & keys"
        sub="Everyone who calls the validation API — their plan, limits, keys and usage."
        actions={
          canWrite && (
            <Btn variant="primary" icon={Plus} onClick={() => setOpen(true)}>
              New client
            </Btn>
          )
        }
      />
      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 p-4 dark:border-ink-800">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input aria-label="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" className={`${inputCls} pl-9`} />
          </div>
          <select aria-label="Client status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls}>
            <option value="">Active & suspended</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="removed">Removed</option>
          </select>
        </div>
        {error && (
          <div className="p-4">
            <ErrorNote text={error} />
          </div>
        )}
        {loading && !data ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty text="No clients here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="stack w-full text-sm">
              <thead className="bg-ink-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500 dark:bg-ink-950/40 dark:text-ink-400">
                <tr>
                  <th className="px-5 py-2.5">Client</th>
                  <th className="px-3 py-2.5">Plan</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Used today</th>
                  <th className="px-3 py-2.5">Req / min</th>
                  <th className="px-3 py-2.5">Keys</th>
                  <th className="px-3 py-2.5">Emails · 30 d</th>
                  <th className="px-3 py-2.5">Last used</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} onClick={() => go(`client/${c.id}`)} className="cursor-pointer border-t border-ink-100 transition hover:bg-brand-50/40 dark:border-ink-800 dark:hover:bg-ink-800/40">
                    <td data-th="Client" className="px-5 py-3">
                      <div className="font-semibold text-ink-900 dark:text-white">{c.name}</div>
                      <div className="text-xs text-ink-500">{c.contact_email ?? `#${c.id}`}</div>
                    </td>
                    <td data-th="Plan" className="px-3 py-3">{c.plan ? <Badge tone="brand">{label(c.plan)}</Badge> : <span className="text-xs text-ink-400">—</span>}</td>
                    <td data-th="Status" className="px-3 py-3">
                      <StatusBadge s={c.status} />
                    </td>
                    <td data-th="Used today" className="px-3 py-3">
                      <UsageBar used={n(c.used_today)} quota={c.daily_quota} />
                    </td>
                    <td data-th="Req / min" className="px-3 py-3 tabular-nums text-ink-700 dark:text-ink-200">{num(c.rate_limit_per_min)}</td>
                    <td data-th="Keys" className="px-3 py-3 tabular-nums text-ink-700 dark:text-ink-200">{num(c.keys)}</td>
                    <td data-th="Emails · 30 d" className="px-3 py-3 tabular-nums text-ink-700 dark:text-ink-200">{num(c.emails_30d)}</td>
                    <td data-th="Last used" className="whitespace-nowrap px-3 py-3 text-xs text-ink-500">{ago(c.last_used_at)}</td>
                    <td className="px-3 py-3 text-ink-400">
                      <ChevronRight className="h-4 w-4" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <NewClient open={open} onClose={() => setOpen(false)} onCreated={reload} />
    </>
  );
}
