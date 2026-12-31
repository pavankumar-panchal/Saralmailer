import { useState } from 'react';
import { Ban, Download, Search } from 'lucide-react';
import { api, downloadCsv, type Settings, type SiteCheck } from '../api';
import { Badge, Btn, Card, Empty, ErrorNote, Loading, PageHead, Pager, StatusBadge } from '../ui';
import { inputCls, label, useLoad, when, selectCls } from '../lib';

const OUTCOMES = ['', 'result', 'free_limit', 'burst_limit', 'blocked', 'error'];
const STATUSES = ['', 'valid', 'invalid', 'risky', 'do_not_mail', 'unknown'];

/** Every address visitors checked on the website, with filters, export and IP blocking. */
export default function Checks({ canWrite }: { canWrite: boolean }) {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [outcome, setOutcome] = useState('');
  const [status, setStatus] = useState('');
  const [days, setDays] = useState(30);
  const [page, setPage] = useState(1);
  const [note, setNote] = useState<string | null>(null);
  const filters = { q: query, outcome, status, days };

  const { data, error, loading } = useLoad(
    () => api<{ total: number; page: number; per: number; rows: SiteCheck[] }>('checks', { query: { ...filters, page, per: 50 } }),
    [query, outcome, status, days, page],
  );
  const settings = useLoad(() => api<Settings>('settings'), []);
  const blocked = new Set(settings.data?.blocked_ips ?? []);

  const toggleBlock = async (ip: string) => {
    const list = blocked.has(ip) ? [...blocked].filter((x) => x !== ip) : [...blocked, ip];
    try {
      const s = await api<Settings>('settings', { method: 'PUT', body: { blocked_ips: list } });
      settings.setData(s);
      setNote(blocked.has(ip) ? `${ip} unblocked.` : `${ip} blocked — its live checks are refused from now on.`);
    } catch (e) {
      setNote((e as Error).message);
    }
  };

  const sel = (v: string, set: (x: string) => void, opts: string[], all: string) => (
    <select
      value={v}
      onChange={(e) => {
        set(e.target.value);
        setPage(1);
      }}
      aria-label={all}
      className={selectCls}
    >
      {opts.map((o) => (
        <option key={o} value={o}>
          {o ? label(o) : all}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <PageHead
        title="Website checks"
        sub="Every address visitors checked in the live demo, including limited and blocked attempts."
        actions={
          <Btn icon={Download} onClick={() => downloadCsv('checks', filters, 'website-checks.csv').catch((e) => setNote(e.message))}>
            Export CSV
          </Btn>
        }
      />
      <Card pad={false}>
        <form
          className="flex flex-wrap items-center gap-2 border-b border-ink-100 p-4 dark:border-ink-800"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(q.trim());
            setPage(1);
          }}
        >
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input aria-label="Search email or IP" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email or exact IP" className={`${inputCls} pl-9`} />
          </div>
          {sel(outcome, setOutcome, OUTCOMES, 'All outcomes')}
          {sel(status, setStatus, STATUSES, 'All results')}
          <select aria-label="Period" value={days} onChange={(e) => (setDays(Number(e.target.value)), setPage(1))} className={selectCls}>
            {[1, 7, 30, 90, 365].map((d) => (
              <option key={d} value={d}>
                Last {d === 1 ? '24 h' : `${d} days`}
              </option>
            ))}
          </select>
          <Btn type="submit" variant="primary">
            Search
          </Btn>
        </form>
        {note && (
          <div className="border-b border-ink-100 px-4 py-2 text-xs text-ink-600 dark:border-ink-800 dark:text-ink-300" role="status">
            {note}
          </div>
        )}
        {error && (
          <div className="p-4">
            <ErrorNote text={error} />
          </div>
        )}
        {loading && !data ? (
          <Loading />
        ) : !data?.rows.length ? (
          <Empty text="No checks match these filters." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="stack w-full text-sm">
                <thead className="bg-ink-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500 dark:bg-ink-950/40 dark:text-ink-400">
                  <tr>
                    <th className="px-4 py-2.5">Time</th>
                    <th className="px-3 py-2.5">Email</th>
                    <th className="px-3 py-2.5">Result</th>
                    <th className="px-3 py-2.5">Reason</th>
                    <th className="px-3 py-2.5">Free check</th>
                    <th className="px-3 py-2.5">Time taken</th>
                    <th className="px-3 py-2.5">Visitor IP</th>
                    <th className="px-4 py-2.5">Browser</th>
                  </tr>
                </thead>
                <tbody className={loading ? 'opacity-60' : ''}>
                  {data.rows.map((r) => (
                    <tr key={r.id} className="border-t border-ink-100 align-top dark:border-ink-800">
                      <td data-th="Time" className="whitespace-nowrap px-4 py-2.5 text-xs text-ink-500">{when(r.created_at)}</td>
                      <td data-th="Email" className="max-w-[260px] truncate px-3 py-2.5 font-mono text-xs text-ink-900 dark:text-ink-100" title={r.email}>
                        {r.email}
                      </td>
                      <td data-th="Result" className="px-3 py-2.5">
                        <StatusBadge s={r.outcome === 'result' ? r.status : r.outcome} />
                      </td>
                      <td data-th="Reason" className="px-3 py-2.5 text-xs text-ink-600 dark:text-ink-300">{r.outcome === 'result' ? label(r.sub_status) : label(r.error_code)}</td>
                      <td data-th="Free check" className="px-3 py-2.5 text-xs">{r.charged ? <Badge tone="brand">used</Badge> : <span className="text-ink-400">free</span>}</td>
                      <td data-th="Time taken" className="whitespace-nowrap px-3 py-2.5 text-xs tabular-nums text-ink-500">{r.ms != null ? `${(r.ms / 1000).toFixed(1)} s` : '—'}</td>
                      <td data-th="Visitor IP" className="whitespace-nowrap px-3 py-2.5">
                        <span className="font-mono text-xs text-ink-700 dark:text-ink-300">{r.ip}</span>
                        {canWrite && r.ip && (
                          <button
                            onClick={() => toggleBlock(r.ip)}
                            title={blocked.has(r.ip) ? 'Unblock this IP' : 'Block this IP from live checks'}
                            className={`ml-1.5 inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              blocked.has(r.ip) ? 'bg-danger-50 text-danger-700 dark:bg-danger-900/30 dark:text-danger-300' : 'text-ink-400 hover:bg-ink-100 hover:text-danger-600 dark:hover:bg-ink-800'
                            }`}
                          >
                            <Ban className="mr-0.5 h-3 w-3" /> {blocked.has(r.ip) ? 'blocked' : 'block'}
                          </button>
                        )}
                      </td>
                      <td data-th="Browser" className="max-w-[200px] truncate px-4 py-2.5 text-xs text-ink-500" title={r.user_agent ?? ''}>
                        {r.user_agent ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} per={50} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
