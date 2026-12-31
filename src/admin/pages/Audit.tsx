import { useState } from 'react';
import { api, type AuditRow } from '../api';
import { Badge, Card, Empty, ErrorNote, Loading, PageHead, Pager } from '../ui';
import { label, useLoad, when } from '../lib';

const TONE: Record<string, 'brand' | 'success' | 'warning' | 'danger' | 'ink'> = {
  login: 'ink', logout: 'ink', client_create: 'success', key_create: 'success', client_active: 'success',
  client_update: 'brand', site_settings: 'brand', admin_update: 'brand', admin_create: 'success',
  key_revoke: 'danger', client_suspended: 'warning', password_change: 'warning',
};

function Detail({ d }: { d: string | null }) {
  if (!d) return <span className="text-ink-400">—</span>;
  let text = d;
  try {
    const o = JSON.parse(d);
    text = Object.entries(o)
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
      .join(' · ');
  } catch {
    /* plain text */
  }
  return (
    <span className="line-clamp-2 break-all font-mono text-[11px] text-ink-600 dark:text-ink-300" title={text}>
      {text}
    </span>
  );
}

/** Who changed what, and when. */
export default function Audit() {
  const [page, setPage] = useState(1);
  const { data, error, loading } = useLoad(() => api<{ total: number; rows: AuditRow[] }>('audit', { query: { page } }), [page]);
  return (
    <>
      <PageHead title="Audit log" sub="Every sign-in and every change made in this console." />
      <Card pad={false}>
        {error && (
          <div className="p-4">
            <ErrorNote text={error} />
          </div>
        )}
        {loading && !data ? (
          <Loading />
        ) : !data?.rows.length ? (
          <Empty text="Nothing logged yet." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="stack w-full text-sm">
                <thead className="bg-ink-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500 dark:bg-ink-950/40 dark:text-ink-400">
                  <tr>
                    <th className="px-5 py-2.5">When</th>
                    <th className="px-3 py-2.5">Admin</th>
                    <th className="px-3 py-2.5">Action</th>
                    <th className="px-3 py-2.5">Target</th>
                    <th className="px-3 py-2.5">Details</th>
                    <th className="px-5 py-2.5">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.id} className="border-t border-ink-100 align-top dark:border-ink-800">
                      <td data-th="When" className="whitespace-nowrap px-5 py-2.5 text-xs text-ink-500">{when(r.created_at)}</td>
                      <td data-th="Admin" className="px-3 py-2.5 text-xs font-semibold text-ink-800 dark:text-ink-100">{r.admin_name ?? '—'}</td>
                      <td data-th="Action" className="px-3 py-2.5">
                        <Badge tone={TONE[r.action] ?? 'ink'}>{label(r.action)}</Badge>
                      </td>
                      <td data-th="Target" className="max-w-[200px] truncate px-3 py-2.5 text-xs text-ink-700 dark:text-ink-200">{r.target || '—'}</td>
                      <td data-th="Details" className="max-w-[380px] px-3 py-2.5">
                        <Detail d={r.detail} />
                      </td>
                      <td data-th="IP" className="whitespace-nowrap px-5 py-2.5 font-mono text-xs text-ink-500">{r.ip}</td>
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
