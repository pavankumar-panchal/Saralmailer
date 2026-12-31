import { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { api } from '../api';
import { Badge, Btn, Card, Empty, ErrorNote, Field, Input, Loading, PageHead } from '../ui';
import { label, useLoad, when } from '../lib';

type Order = { id: number; name: string; email: string | null; plan: string; period: string; total_paise: number; status: string; payment_id: string | null; order_id: string; created_at: string; paid_until: string | null };
type Pay = { configured: boolean; key_id: string; orders: Order[] };

/** Online payment (owner only): the Razorpay keys and what was bought. The saved secret is never sent back to the page. */
export default function Payments() {
  const { data, error, setData } = useLoad(() => api<Pay>('pay'), []);
  const [keyId, setKeyId] = useState('');
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setKeyId(data?.key_id ?? ''), [data]);

  if (error) return <ErrorNote text={error} />;
  if (!data) return <Loading />;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const next = await api<Pay>('pay', { method: 'PUT', body: { key_id: keyId, key_secret: secret } });
      setData(next);
      setSecret('');
      setMsg({ ok: true, text: next.configured ? 'Saved. Razorpay accepted the keys.' : 'Online payment is switched off.' });
    } catch (e2) {
      setMsg({ ok: false, text: (e2 as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Payments" sub="Users buy plans in their account; the money goes to your Razorpay account." />
      <Card title="Razorpay keys" className="max-w-3xl">
        <p className="mb-4 text-xs text-ink-500 dark:text-ink-400">
          From the Razorpay dashboard: Account &amp; Settings → API Keys. Test keys (rzp_test_…) take no money; use them to try it first. Clear both fields to switch payment off.
        </p>
        <form className="space-y-4" onSubmit={save}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Key ID">
              <Input autoComplete="off" value={keyId} onChange={(e) => setKeyId(e.target.value)} placeholder="rzp_live_…" />
            </Field>
            <Field label="Key Secret" hint={data.configured ? 'Leave empty to keep the saved one.' : undefined}>
              <Input type="password" autoComplete="new-password" value={secret} onChange={(e) => setSecret(e.target.value)} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-500 dark:text-ink-400">
              <CheckCircle2 className={`h-4 w-4 ${data.configured ? 'text-success-500' : 'text-danger-500'}`} />
              {!data.configured ? 'Off: users are asked to email you' : data.key_id.startsWith('rzp_test_') ? 'Test mode: no real money is taken' : 'Live: users can pay'}
            </span>
            <Btn type="submit" variant="primary" icon={Save} loading={busy}>Save</Btn>
          </div>
        </form>
        {msg && (
          <div className={`mt-4 rounded-xl px-3.5 py-2.5 text-sm ${msg.ok ? 'bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300' : 'bg-danger-50 text-danger-700 dark:bg-danger-900/30 dark:text-danger-300'}`} role="status">
            {msg.text}
          </div>
        )}
      </Card>

      <Card title="Orders" pad={false} className="mt-4">
        {data.orders.length === 0 ? (
          <Empty text="No orders yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="stack w-full text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-ink-500 dark:text-ink-400">
                <tr>{['Started', 'User', 'Plan', 'Amount', 'Status', 'Payment ID'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
                {data.orders.map((o) => (
                  <tr key={o.id} className="text-ink-700 dark:text-ink-200">
                    <td data-th="Started" className="whitespace-nowrap px-4 py-3 text-xs">{when(o.created_at)}</td>
                    <td data-th="User" className="px-4 py-3">
                      <span className="block font-semibold text-ink-900 dark:text-white">{o.name}</span>
                      <span className="block text-xs text-ink-500 dark:text-ink-400">{o.email}</span>
                    </td>
                    <td data-th="Plan" className="px-4 py-3">{label(o.plan)}, {o.period}</td>
                    <td data-th="Amount" className="px-4 py-3 tabular-nums">₹{(o.total_paise / 100).toLocaleString('en-IN')}</td>
                    <td data-th="Status" className="px-4 py-3"><Badge tone={o.status === 'paid' ? 'success' : 'ink'}>{o.status === 'paid' ? 'Paid' : 'Not paid'}</Badge></td>
                    <td data-th="Payment ID" className="break-all px-4 py-3 font-mono text-xs">{o.payment_id ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
