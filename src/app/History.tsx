import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import { Btn, Empty, ErrorNote, Loading, StatusBadge } from '@/admin/ui';
import { inputCls, label, num, when } from '@/admin/lib';
import { api, downloadHistory, type History as Data } from './api';
import { Headline, Panel } from './ui';

const KINDS = [['', 'All checks'], ['single', 'Single'], ['bulk', 'Bulk']] as const;
const RESULTS = [['', 'Any result'], ['valid', 'Valid'], ['invalid', 'Not valid']] as const;

function Tabs<T extends string>({ items, value, onChange }: { items: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 rounded-xl bg-ink-100/80 p-1 dark:bg-ink-800/70">
      {items.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${value === v ? 'bg-white text-ink-900 shadow-soft dark:bg-ink-950 dark:text-white' : 'text-ink-500 hover:text-brand-600 dark:text-ink-400'}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Every address this account has checked, one by one and in lists. */
export default function History() {
  const [kind, setKind] = useState<'' | 'single' | 'bulk'>('');
  const [filter, setFilter] = useState<'' | 'valid' | 'invalid'>('');
  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // the search runs a moment after typing stops
  useEffect(() => {
    const t = window.setTimeout(() => (setQ(typed.trim()), setPage(1)), 350);
    return () => window.clearTimeout(t);
  }, [typed]);
  useEffect(() => {
    let live = true;
    setErr(null);
    api<Data>('history', { query: { kind, filter, q, page } })
      .then((d) => live && setData(d))
      .catch((e: Error) => live && setErr(e.message));
    return () => {
      live = false;
    };
  }, [kind, filter, q, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.per_page)) : 1;
  const sum = data?.summary;
  const cards = [
    ['Addresses checked', sum?.total, 'text-ink-900 dark:text-white'],
    ['Valid', sum?.valid, 'text-success-600 dark:text-success-400'],
    ['Not valid', sum?.invalid, 'text-danger-600 dark:text-danger-400'],
    ['Single checks', sum?.single, 'text-brand-600 dark:text-brand-400'],
    ['From lists', sum?.bulk, 'text-accent-600 dark:text-accent-400'],
  ] as const;

  return (
    <>
      <Headline title="Your history." accent="Every address, kept." sub="Everything this account has checked, one at a time, in lists and through your API key." />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map(([name, value, tone]) => (
          <Panel key={name} className="p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-500 dark:text-ink-400">{name}</div>
            <div className={`mt-1 text-2xl font-extrabold tabular-nums ${tone}`}>{value == null ? '…' : num(value)}</div>
          </Panel>
        ))}
      </div>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-200/70 p-4 dark:border-ink-800">
          <label className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input aria-label="Search addresses" placeholder="Search an address or domain" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={100} className={`${inputCls} pl-9`} />
          </label>
          <Tabs items={KINDS} value={kind} onChange={(v) => (setKind(v), setPage(1))} />
          <Tabs items={RESULTS} value={filter} onChange={(v) => (setFilter(v), setPage(1))} />
          <Btn size="sm" icon={Download} disabled={!data?.total} onClick={() => downloadHistory({ kind, filter, q }).catch((e: Error) => setErr(e.message))}>
            Download CSV
          </Btn>
        </div>
        {err && <div className="p-4"><ErrorNote text={err} /></div>}
        {!data ? (
          !err && <Loading />
        ) : data.rows.length === 0 ? (
          <Empty text={q || kind || filter ? 'Nothing matches.' : 'No checks yet. They will appear here.'} />
        ) : (
          <div className="scrollbar-thin overflow-x-auto">
            <table className="stack w-full sm:min-w-[640px] text-left text-sm">
              <thead className="text-[10px] uppercase tracking-wider text-ink-500 dark:text-ink-400">
                <tr>
                  {['Email', 'Result', 'Detail', 'Confidence', 'Checked in', 'When'].map((h) => (
                    <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-200/60 dark:divide-ink-800">
                {data.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-brand-50/50 dark:hover:bg-brand-950/30">
                    <td data-th="Email" className="break-all px-4 py-3 font-mono text-xs text-ink-900 dark:text-white">{r.email}</td>
                    <td data-th="Result" className="px-4 py-3"><StatusBadge s={r.status ?? (r.job === 'processing' ? 'processing' : 'not_checked')} /></td>
                    <td data-th="Detail" className="px-4 py-3 text-xs text-ink-600 dark:text-ink-300">{r.sub_status ? label(r.sub_status) : '—'}</td>
                    <td data-th="Confidence" className="px-4 py-3 text-xs tabular-nums text-ink-600 dark:text-ink-300">{r.confidence != null ? `${r.confidence}%` : '—'}</td>
                    <td data-th="Checked in" className="max-w-[180px] truncate px-4 py-3 text-xs text-ink-600 dark:text-ink-300" title={r.list ?? undefined}>{r.kind === 'bulk' ? r.list || 'List' : 'Single check'}</td>
                    <td data-th="When" className="whitespace-nowrap px-4 py-3 text-xs text-ink-500 dark:text-ink-400">{when(r.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.total > data.per_page && (
          <div className="flex items-center justify-between gap-2 border-t border-ink-200/70 px-4 py-3 text-xs text-ink-500 dark:border-ink-800 dark:text-ink-400">
            <span>{num(data.total)} addresses · page {page} of {num(pages)}</span>
            <div className="flex gap-1.5">
              <Btn size="sm" icon={ChevronLeft} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn>
              <Btn size="sm" icon={ChevronRight} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Btn>
            </div>
          </div>
        )}
      </Panel>
    </>
  );
}
