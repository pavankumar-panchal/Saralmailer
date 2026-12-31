import { useState, type FormEvent } from 'react';
import { Gauge, Pause, Play, Search } from 'lucide-react';
import { api, type Num } from '../api';
import { PLAN_PRESETS } from '../plans';
import { Btn, Card, Empty, ErrorNote, Field, Input, Loading, Modal, PageHead, StatusBadge, Badge } from '../ui';
import { ago, go, label, n, num, useLoad } from '../lib';
import { UsageBar } from './Clients';

type Row = {
  id: number;
  name: string;
  email: string;
  client_id: number;
  status: string;
  daily_quota: number;
  max_emails_per_bulk: number;
  used_today: Num;
  plan: string | null;
  last_login_at: string | null;
};

/** Raising a user's limit after they buy: a plan, or their own numbers. */
function LimitForm({ user, onDone }: { user: Row; onDone: () => void }) {
  const [plan, setPlan] = useState(user.plan ?? 'free');
  const [quota, setQuota] = useState(String(user.daily_quota));
  const [bulk, setBulk] = useState(String(user.max_emails_per_bulk));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = (id: string) => {
    const p = PLAN_PRESETS.find((x) => x.id === id)!;
    setPlan(id);
    setQuota(String(p.limits.daily_quota));
    setBulk(String(p.limits.max_emails_per_bulk));
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const preset = PLAN_PRESETS.find((x) => x.id === plan);
      await api('client', {
        method: 'PUT',
        query: { id: user.client_id },
        body: {
          ...(preset?.limits ?? {}),
          // the account page asks for progress every few seconds: never fewer requests a minute than a new account has
          ...(preset ? { rate_limit_per_min: Math.max(60, preset.limits.rate_limit_per_min) } : {}),
          daily_quota: Number(quota),
          max_emails_per_bulk: Number(bulk),
          plan,
        },
      });
      onDone();
    } catch (e2) {
      setErr((e2 as Error).message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-ink-500 dark:text-ink-400">{user.name} · {user.email}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PLAN_PRESETS.map((p) => (
          <button key={p.id} type="button" aria-pressed={plan === p.id} onClick={() => pick(p.id)} className={`rounded-xl border p-2.5 text-left ${plan === p.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/60' : 'border-ink-200 dark:border-ink-700'}`}>
            <span className="block text-sm font-bold text-ink-900 dark:text-white">{p.name}</span>
            <span className="block text-[11px] text-ink-500 dark:text-ink-400">{p.note}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Checks per day">
          <Input type="number" min={1} max={100000000} value={quota} onChange={(e) => (setQuota(e.target.value), setPlan('custom'))} required />
        </Field>
        <Field label="Addresses per upload">
          <Input type="number" min={1} max={500000} value={bulk} onChange={(e) => (setBulk(e.target.value), setPlan('custom'))} required />
        </Field>
      </div>
      {err && <ErrorNote text={err} />}
      <div className="flex justify-end">
        <Btn type="submit" variant="primary" loading={busy}>Save limit</Btn>
      </div>
    </form>
  );
}

export default function Users({ canWrite }: { canWrite: boolean }) {
  const { data, error, loading, reload } = useLoad(() => api<{ users: Row[] }>('users'), []);
  const [find, setFind] = useState('');
  const [edit, setEdit] = useState<Row | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  if (loading && !data) return <Loading />;
  const rows = (data?.users ?? []).filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(find.toLowerCase()));

  const setStatus = async (u: Row) => {
    setFailed(null);
    try {
      await api('client', { method: 'PUT', query: { id: u.client_id }, body: { status: u.status === 'active' ? 'suspended' : 'active' } });
      reload();
    } catch (e) {
      setFailed((e as Error).message);
    }
  };

  return (
    <>
      <PageHead title="Users" sub="People who signed up on the website. Free accounts get 100 checks a day; raise a limit after a purchase." />
      {(error || failed) && <div className="mb-3"><ErrorNote text={(error || failed)!} /></div>}
      <Card pad={false}>
        <div className="relative border-b border-ink-100 p-4 dark:border-ink-800">
          <Search className="pointer-events-none absolute left-7 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <Input aria-label="Find a user" placeholder="Find by name or email" value={find} onChange={(e) => setFind(e.target.value)} className="pl-9" />
        </div>
        {rows.length === 0 ? (
          <Empty text="No users yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="stack w-full text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-ink-500 dark:text-ink-400">
                <tr>{['User', 'Used today', 'Plan', 'Status', 'Last sign-in', ''].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td data-th="User" className="px-4 py-3">
                      <button type="button" onClick={() => go(`client/${u.client_id}`)} className="text-left">
                        <span className="block font-semibold text-ink-900 hover:text-brand-600 dark:text-white">{u.name}</span>
                        <span className="block text-xs text-ink-500 dark:text-ink-400">{u.email}</span>
                      </button>
                    </td>
                    <td data-th="Used today" className="px-4 py-3"><UsageBar used={n(u.used_today)} quota={u.daily_quota} /></td>
                    <td data-th="Plan" className="px-4 py-3"><Badge tone={u.plan && u.plan !== 'free' ? 'brand' : 'ink'}>{label(u.plan ?? 'free')}</Badge></td>
                    <td data-th="Status" className="px-4 py-3"><StatusBadge s={u.status} /></td>
                    <td data-th="Last sign-in" className="px-4 py-3 text-xs text-ink-500 dark:text-ink-400">{ago(u.last_login_at)}</td>
                    <td className="px-4 py-3">
                      {canWrite && u.status !== 'removed' && (
                        <div className="flex justify-end gap-1.5">
                          <Btn size="sm" icon={Gauge} onClick={() => setEdit(u)}>Change limit</Btn>
                          <Btn size="sm" variant="ghost" icon={u.status === 'active' ? Pause : Play} onClick={() => setStatus(u)}>{u.status === 'active' ? 'Suspend' : 'Activate'}</Btn>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-ink-100 px-4 py-2.5 text-xs text-ink-500 dark:border-ink-800 dark:text-ink-400">{num(rows.length)} users</p>
      </Card>
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Change limit" wide>
        {edit && <LimitForm key={edit.id} user={edit} onDone={() => (setEdit(null), reload())} />}
      </Modal>
    </>
  );
}
