import { useState, type FormEvent } from 'react';
import { KeyRound, Plus, UserCheck, UserX } from 'lucide-react';
import { api, type Admin, type AdminRow } from '../api';
import { Badge, Btn, Card, Empty, ErrorNote, Field, Input, Loading, Modal, PageHead, StatusBadge } from '../ui';
import { inputCls, ago, useLoad, selectCls } from '../lib';

const genPassword = () => {
  const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint32Array(16));
  return Array.from(r, (x) => a[x % a.length]).join('');
};

/** Owner-only: who can sign in to this console, and with which role. */
export default function Admins({ me }: { me: Admin }) {
  const { data, error, loading, reload } = useLoad(() => api<{ admins: AdminRow[] }>('admins'), []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ username: '', name: '', role: 'admin', password: genPassword() });
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api('admins', { method: 'POST', body: form });
      setDone(`${form.username} can now sign in with the password: ${form.password}`);
      reload();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const update = async (id: number, body: object, okText?: string) => {
    try {
      await api('admin', { method: 'PUT', query: { id }, body });
      if (okText) alert(okText);
      reload();
    } catch (e) {
      alert((e as Error).message);
    }
  };

  return (
    <>
      <PageHead
        title="Admins"
        sub="Owner: everything. Admin: everything except managing admins. Viewer: read-only."
        actions={
          <Btn variant="primary" icon={Plus} onClick={() => (setForm({ username: '', name: '', role: 'admin', password: genPassword() }), setDone(null), setErr(null), setOpen(true))}>
            Add admin
          </Btn>
        }
      />
      <Card pad={false}>
        {error && (
          <div className="p-4">
            <ErrorNote text={error} />
          </div>
        )}
        {loading && !data ? (
          <Loading />
        ) : !data?.admins.length ? (
          <Empty text="No admins." />
        ) : (
          <ul className="divide-y divide-ink-100 dark:divide-ink-800">
            {data.admins.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gradient-brand text-xs font-bold uppercase text-white">{a.username.slice(0, 2)}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-semibold text-ink-900 dark:text-white">
                    {a.name || a.username} {a.id === me.id && <Badge>you</Badge>}
                  </div>
                  <div className="text-xs text-ink-500">
                    @{a.username} · last sign-in {ago(a.last_login_at)}
                  </div>
                </div>
                <Badge tone={a.role === 'viewer' ? 'ink' : 'brand'}>{a.role}</Badge>
                <StatusBadge s={a.status} />
                {a.id !== me.id && a.role !== 'owner' && (
                  <div className="flex flex-wrap gap-1.5">
                    <select value={a.role} onChange={(e) => update(a.id, { role: e.target.value })} className={`${selectCls} py-1 text-xs`}>
                      <option value="admin">admin</option>
                      <option value="viewer">viewer</option>
                    </select>
                    <Btn
                      size="sm"
                      icon={KeyRound}
                      onClick={() => {
                        const p = genPassword();
                        if (confirm(`Reset ${a.username}'s password? They will be signed out.`)) update(a.id, { password: p }, `New password for ${a.username}: ${p}`);
                      }}
                    >
                      Reset password
                    </Btn>
                    {a.status === 'active' ? (
                      <Btn size="sm" variant="danger" icon={UserX} onClick={() => confirm(`Disable ${a.username}?`) && update(a.id, { status: 'disabled' })}>
                        Disable
                      </Btn>
                    ) : (
                      <Btn size="sm" icon={UserCheck} onClick={() => update(a.id, { status: 'active' })}>
                        Enable
                      </Btn>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add admin">
        {done ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-success-50 p-3 text-sm text-success-800 dark:bg-success-900/30 dark:text-success-200">{done}</div>
            <p className="text-xs text-ink-500">Share it privately; they can change it under “My account”.</p>
            <div className="flex justify-end">
              <Btn variant="primary" onClick={() => setOpen(false)}>
                Done
              </Btn>
            </div>
          </div>
        ) : (
          <form onSubmit={create} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Username">
                <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required autoFocus />
              </Field>
              <Field label="Name">
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
            </div>
            <Field label="Role">
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputCls}>
                <option value="admin">Admin — manage clients, keys and limits</option>
                <option value="viewer">Viewer — read only</option>
              </select>
            </Field>
            <Field label="Password" hint="Generated for you; change it if you like (10+ characters).">
              <Input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="font-mono" minLength={10} required />
            </Field>
            {err && <ErrorNote text={err} />}
            <div className="flex justify-end gap-2">
              <Btn onClick={() => setOpen(false)}>Cancel</Btn>
              <Btn type="submit" variant="primary" loading={busy}>
                Create admin
              </Btn>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
