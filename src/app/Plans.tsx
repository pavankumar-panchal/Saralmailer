import { useEffect, useState } from 'react';
import { Check, CheckCircle2, CreditCard, Loader2, Mail } from 'lucide-react';
import { Badge, ErrorNote, Loading } from '@/admin/ui';
import { label, num } from '@/admin/lib';
import { site } from '@/config/site';
import { api, type Checkout, type Plan, type Plans as Data, type User } from './api';
import { Headline, Panel } from './ui';
import { bigButton } from './style';

type Razorpay = new (options: Record<string, unknown>) => { open: () => void };
declare global {
  interface Window {
    Razorpay?: Razorpay;
  }
}

/** Razorpay's own payment window, fetched the first time someone pays. */
function checkout(): Promise<Razorpay> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  return new Promise((done, failed) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => (window.Razorpay ? done(window.Razorpay) : failed(new Error('The payment window could not be opened.')));
    s.onerror = () => (s.remove(), failed(new Error('The payment window could not be loaded. Check your connection.')));
    document.head.appendChild(s);
  });
}

const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const day = (s: string) => new Date(s.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const talk = (user: User, what: string) =>
  `mailto:${site.contactEmail}?subject=${encodeURIComponent(`SaralMailer ${what}`)}&body=${encodeURIComponent(`Account: ${user.email}\nChecks needed per day: `)}`;

export default function Plans({ user }: { user: User }) {
  const [data, setData] = useState<Data | null>(null);
  const [yearly, setYearly] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => api<Data>('plans').then(setData);
  useEffect(() => {
    load().catch((e: Error) => setErr(e.message));
  }, []);

  const buy = async (plan: Plan) => {
    setBusy(plan.id);
    setErr(null);
    setMsg(null);
    try {
      const Pay = await checkout();
      const o = await api<Checkout>('order', { body: { plan: plan.id, period: yearly ? 'yearly' : 'monthly' } });
      new Pay({
        key: o.key_id,
        order_id: o.order_id,
        amount: o.amount,
        currency: 'INR',
        name: 'SaralMailer',
        description: o.description,
        prefill: { name: o.name, email: o.email },
        theme: { color: '#4f46e5' },
        modal: { ondismiss: () => setBusy(null) },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const done = await api<{ paid: boolean }>('payment', { body: { order_id: r.razorpay_order_id, payment_id: r.razorpay_payment_id, signature: r.razorpay_signature } });
            await load();
            setMsg(done.paid ? `Payment received. Your ${plan.name} plan is active.` : 'Payment received. Your plan starts in a few minutes, as soon as Razorpay confirms it.');
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setBusy(null);
          }
        },
      }).open();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(null);
    }
  };

  const current = data?.current ?? null;
  const rank = (id?: string) => data?.plans.findIndex((p) => p.id === id) ?? -1;

  return (
    <>
      <Headline title="Choose your plan." accent="Check more every day." sub="Pay online and your new limit is ready at once. No automatic renewal." />
      {err && <div className="mb-5"><ErrorNote text={err} /></div>}
      {msg && (
        <div role="status" className="mb-5 flex items-center justify-center gap-2 rounded-2xl border border-success-200 bg-success-50 px-4 py-3 text-sm font-semibold text-success-700 dark:border-success-800 dark:bg-success-900/30 dark:text-success-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
        </div>
      )}
      {!data ? (
        !err && <Loading />
      ) : (
        <>
          <p className="mb-4 text-center text-sm text-ink-600 dark:text-ink-300">
            You are on <b className="text-ink-900 dark:text-white">{label(user.plan)}</b>: {num(user.daily_limit)} checks a day
            {current && <>, until <b className="text-ink-900 dark:text-white">{day(current.paid_until)}</b></>}.
          </p>
          <div className="mb-6 flex flex-col items-center gap-2">
            <div className="inline-flex rounded-full border border-ink-200 bg-white p-1 shadow-soft dark:border-ink-700 dark:bg-ink-900">
              {(['Monthly', 'Yearly'] as const).map((x) => (
                <button key={x} type="button" aria-pressed={(x === 'Yearly') === yearly} onClick={() => setYearly(x === 'Yearly')} className={`rounded-full px-5 py-2 text-sm font-semibold ${(x === 'Yearly') === yearly ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white' : 'text-ink-600 dark:text-ink-300'}`}>
                  {x}
                </button>
              ))}
            </div>
            <span className="text-xs text-ink-500 dark:text-ink-400">Yearly: pay for 10 months, get 12.</span>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {data.plans.map((p) => {
              const price = yearly ? p.yearly : p.monthly;
              const gst = Math.round(price * data.gst) / 100;
              const mine = current?.plan === p.id;
              const lower = !!current && rank(current.plan) > rank(p.id);
              return (
                <Panel key={p.id} className="flex h-full flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">{p.name}</h2>
                    {mine && <Badge tone="success">Your plan</Badge>}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold tabular-nums tracking-tight text-ink-900 dark:text-white">{rupees(price)}</span>
                    <span className="text-sm text-ink-500 dark:text-ink-400">/{yearly ? 'year' : 'month'}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-500 dark:text-ink-400">
                    + {rupees(gst)} GST = <b className="text-ink-900 dark:text-white">{rupees(price + gst)}</b> to pay
                  </p>
                  <Features items={[`${num(p.daily)} checks a day`, `Up to ${num(p.per_list)} addresses in one list`, `${p.lists_at_once} list${p.lists_at_once > 1 ? 's' : ''} checked at a time`, 'Single, bulk and API checks', 'History and CSV downloads']} />
                  {data.online ? (
                    <button type="button" onClick={() => buy(p)} disabled={!!busy || lower || user.status !== 'active'} className={`${bigButton} mt-6 w-full`}>
                      {busy === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                      {lower ? 'Available when your plan ends' : mine ? 'Add more time' : `Buy ${p.name}`}
                    </button>
                  ) : (
                    <a href={talk(user, `${p.name} plan`)} className={`${bigButton} mt-6 w-full`}>
                      <Mail className="h-4 w-4" /> Ask for {p.name}
                    </a>
                  )}
                </Panel>
              );
            })}
            <Panel className="flex h-full flex-col p-6">
              <h2 className="text-sm font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400">Enterprise</h2>
              <div className="mt-4 text-4xl font-extrabold tracking-tight text-ink-900 dark:text-white">Custom</div>
              <p className="mt-1 text-xs text-ink-500 dark:text-ink-400">For high volume and custom terms</p>
              <Features items={['More than 5,000 checks a day', 'Longer lists', 'Volume pricing and invoicing', 'Dedicated onboarding']} />
              <a href={talk(user, 'Enterprise plan')} className={`${bigButton} mt-6 w-full`}>
                <Mail className="h-4 w-4" /> Talk to us
              </a>
            </Panel>
          </div>

          {data.orders.length > 0 && (
            <Panel className="mt-8 overflow-hidden">
              <div className="border-b border-ink-200/70 px-6 py-4 text-base font-bold text-ink-900 dark:border-ink-800 dark:text-white">Your payments</div>
              <div className="scrollbar-thin overflow-x-auto">
                <table className="stack w-full sm:min-w-[560px] text-left text-sm">
                  <thead className="text-[10px] uppercase tracking-wider text-ink-500 dark:text-ink-400">
                    <tr>{['Paid on', 'Plan', 'Amount', 'Valid until', 'Payment ID'].map((h) => <th key={h} className="px-6 py-3 font-semibold">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-ink-200/60 dark:divide-ink-800">
                    {data.orders.map((o) => (
                      <tr key={o.id} className="text-ink-700 dark:text-ink-200">
                        <td data-th="Paid on" className="whitespace-nowrap px-6 py-3">{day(o.paid_at)}</td>
                        <td data-th="Plan" className="px-6 py-3">{label(o.plan)}, {o.period}</td>
                        <td data-th="Amount" className="px-6 py-3 tabular-nums">{rupees(o.total_paise / 100)}</td>
                        <td data-th="Valid until" className="whitespace-nowrap px-6 py-3">{day(o.paid_until)}</td>
                        <td data-th="Payment ID" className="break-all px-6 py-3 font-mono text-xs">{o.payment_id ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </>
      )}
    </>
  );
}

function Features({ items }: { items: string[] }) {
  return (
    <ul className="mt-5 flex-1 space-y-2.5">
      {items.map((f) => (
        <li key={f} className="flex items-start gap-2.5 text-sm text-ink-600 dark:text-ink-300">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-success-500" strokeWidth={3} />
          {f}
        </li>
      ))}
    </ul>
  );
}
