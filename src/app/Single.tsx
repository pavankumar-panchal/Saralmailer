import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AtSign, Globe2, History, Inbox, Loader2, Search, ShieldCheck, Wand2 } from 'lucide-react';
import { ErrorNote, StatusBadge } from '@/admin/ui';
import { label } from '@/admin/lib';
import { StatusEmblem } from '@/components/svg/Art';
import { api, type Result } from './api';
import { Headline, Panel, PanelTitle } from './ui';
import { bigButton, emblemKind } from './style';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const CHECKS = [
  { icon: AtSign, title: 'Syntax and typos', text: 'Broken addresses and slips such as gmial.com are caught first.' },
  { icon: Globe2, title: 'Domain and mail server', text: 'The domain has to exist and be set up to receive mail.' },
  { icon: Inbox, title: 'The mailbox itself', text: 'The receiving server is asked, without sending a message.' },
];

function Verdict({ r }: { r: Result }) {
  const good = r.result === 'valid';
  const facts = [
    ['Detail', r.sub_status ? label(r.sub_status) : null],
    ['Mail provider', r.smtp_provider ? label(r.smtp_provider) : null],
  ].filter((f): f is [string, string] => !!f[1]);
  return (
    <motion.div key={`${r.id}-${r.email}`} role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
      <Panel className="p-6">
        <div className="flex flex-wrap items-center gap-4">
          <StatusEmblem kind={emblemKind(r.status, r.result)} size={64} />
          <div className="min-w-0 flex-1">
            <div className={`text-xl font-extrabold tracking-tight ${good ? 'text-success-600 dark:text-success-400' : 'text-danger-600 dark:text-danger-400'}`}>{good ? 'Valid' : 'Not valid'}</div>
            <div className="break-all font-mono text-sm text-ink-900 dark:text-white">{r.email}</div>
          </div>
          <StatusBadge s={r.status} />
        </div>
        {r.confidence != null && (
          <div className="mt-5">
            <div className="flex justify-between text-xs font-semibold text-ink-500 dark:text-ink-400">
              <span>Confidence</span>
              <span className="tabular-nums">{r.confidence}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-200/70 dark:bg-ink-800">
              <motion.div initial={{ width: 0 }} animate={{ width: `${r.confidence}%` }} transition={{ duration: 0.8 }} className={`h-full rounded-full bg-gradient-to-r ${good ? 'from-success-500 to-cyan-400' : 'from-danger-500 to-rose-400'}`} />
            </div>
          </div>
        )}
        {facts.length > 0 && (
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {facts.map(([k, v]) => (
              <div key={k} className="rounded-2xl border border-ink-200/70 px-4 py-3 dark:border-ink-800">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">{k}</dt>
                <dd className="mt-0.5 text-sm font-semibold text-ink-900 dark:text-white">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {r.did_you_mean && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-ink-800 dark:border-brand-900 dark:bg-brand-950/50 dark:text-ink-100">
            <Wand2 className="h-4 w-4 shrink-0 text-brand-500" />
            <span>
              Did you mean <b className="break-all">{r.did_you_mean}</b>?
            </span>
          </div>
        )}
      </Panel>
    </motion.div>
  );
}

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
      <Headline title="Check one email." accent="Know before you send." sub="See whether a mailbox can receive mail before you write to it." />
      <div className="mx-auto max-w-3xl">
        <form onSubmit={submit} className="flex flex-col gap-2 rounded-2xl border border-ink-200/80 bg-white/80 p-2 shadow-glow backdrop-blur-xl focus-within:border-brand-400 dark:border-ink-700 dark:bg-ink-900/70 sm:flex-row">
          <label className="flex min-w-0 flex-1 items-center gap-3 px-3">
            <AtSign className="h-5 w-5 shrink-0 text-ink-400" />
            <input type="text" inputMode="email" aria-label="Email address" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={150} autoFocus className="w-full bg-transparent py-3 font-mono text-sm text-ink-900 outline-none placeholder:text-ink-400 dark:text-white" />
          </label>
          <button type="submit" disabled={busy || limit} className={bigButton}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {busy ? 'Checking…' : 'Check email'}
          </button>
        </form>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-500 dark:text-ink-400">
          <ShieldCheck className="h-3.5 w-3.5 text-success-500" />
          {limit ? 'You have used today’s checks.' : 'No message is sent to the address. One check uses one of today’s checks.'}
        </p>
        {err && <div className="mt-4"><ErrorNote text={err} /></div>}
        <AnimatePresence mode="wait">{top && <Verdict r={top} />}</AnimatePresence>
      </div>

      {rows.length === 0 ? (
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {CHECKS.map((c) => (
            <Panel key={c.title} className="h-full p-5">
              <PanelTitle icon={c.icon}>{c.title}</PanelTitle>
              <p className="mt-3 text-sm leading-relaxed text-ink-500 dark:text-ink-400">{c.text}</p>
            </Panel>
          ))}
        </div>
      ) : (
        <div className="mx-auto mt-5 max-w-3xl">
          <Panel className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-ink-200/70 px-5 py-3.5 text-sm font-bold text-ink-900 dark:border-ink-800 dark:text-white">
              <History className="h-4 w-4 text-brand-500" /> Checked in this visit
            </div>
            <ul className="divide-y divide-ink-200/60 dark:divide-ink-800">
              {rows.map((r) => (
                <li key={`${r.id}-${r.email}`} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <StatusEmblem kind={emblemKind(r.status, r.result)} size={28} />
                  <span className="min-w-0 flex-1 break-all font-mono text-xs text-ink-900 dark:text-white">{r.email}</span>
                  <StatusBadge s={r.status} />
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </>
  );
}
