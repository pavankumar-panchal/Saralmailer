import { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Ban, Globe2, KeyRound, MailCheck, RefreshCw, Users } from 'lucide-react';
import { useIsDark } from '@/hooks/useFx';
import { api, type Overview as Data } from '../api';
import { Btn, Card, Empty, ErrorNote, Loading, PageHead, Stat, StatusBadge } from '../ui';
import { STATUS_COLOR, ago, label, n, num, shortDay, go, fillDays } from '../lib';

const PERIODS = [7, 30, 90];

function ChartTip({ active, payload, label: l }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs shadow-lift dark:border-ink-700 dark:bg-ink-900">
      <div className="mb-1 font-semibold text-ink-900 dark:text-white">{l && /\d{4}-/.test(l) ? shortDay(l) : l}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-ink-600 dark:text-ink-300">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} /> {p.name}: <b className="tabular-nums">{num(p.value)}</b>
        </div>
      ))}
    </div>
  );
}

export default function Overview() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const dark = useIsDark();
  const grid = dark ? '#1e293b' : '#eef2f7';
  const axis = dark ? '#64748b' : '#94a3b8';

  const load = (d = days) => {
    setLoading(true);
    api<Data>('overview', { query: { days: d } })
      .then((r) => (setData(r), setError(null)))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => load(), []);

  const period = (
    <div className="inline-flex rounded-xl border border-ink-200 bg-white p-1 dark:border-ink-700 dark:bg-ink-900">
      {PERIODS.map((p) => (
        <button
          key={p}
          onClick={() => {
            setDays(p);
            load(p);
          }}
          className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${days === p ? 'bg-gradient-to-r from-brand-600 to-accent-600 text-white' : 'text-ink-600 hover:text-ink-900 dark:text-ink-300'}`}
        >
          {p} days
        </button>
      ))}
    </div>
  );

  return (
    <>
      <PageHead
        title="Overview"
        sub="Website live checks and API traffic at a glance."
        actions={
          <>
            {period}
            <Btn size="sm" icon={RefreshCw} loading={loading} onClick={() => load()}>
              Refresh
            </Btn>
          </>
        }
      />
      {error && <ErrorNote text={error} />}
      {!data ? (
        !error && <Loading />
      ) : (
        <div className="space-y-5">
          {data.warnings?.map((w) => (
            <ErrorNote key={w} text={w} />
          ))}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Stat icon={Globe2} label="Website checks" value={num(data.site.checks)} sub={`${num(data.site.today)} today`} />
            <Stat icon={Users} label="Unique visitors" value={num(data.site.visitors)} sub={`${num(data.site.visitors_today)} today`} tone="success" />
            <Stat icon={Ban} label="Free-limit hits" value={num(data.site.limit_hits)} sub={`${num(data.site.blocked)} blocked / burst`} tone="warning" />
            <Stat icon={MailCheck} label="API emails checked" value={num(data.api.emails)} sub={`${num(data.apiToday.emails)} today`} tone="fuchsia" />
            <Stat icon={KeyRound} label="Active API clients" value={num(data.clients.active)} sub={`${num(data.clients.keys)} active keys · ${num(data.clients.suspended)} suspended`} />
            <Stat icon={Activity} label="API requests" value={num(data.api.requests)} sub={`${num(data.api.rate_limited)} rate-limited · ${num(data.api.errors)} errors`} tone="danger" />
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card title="Website checks per day" className="xl:col-span-2">
              {data.siteDaily.length === 0 ? (
                <Empty text="No website checks in this period yet." />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer>
                    <AreaChart data={fillDays(data.siteDaily, data.days, { checks: 0, visitors: 0, limit_hits: 0 }).map((d) => ({ day: d.day, Checks: n(d.checks), Visitors: n(d.visitors), 'Limit hits': n(d.limit_hits) }))}>
                      <defs>
                        <linearGradient id="gChecks" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" stopColor="#3186fc" stopOpacity={0.35} />
                          <stop offset="1" stopColor="#3186fc" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gVis" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" stopColor="#8b5cf6" stopOpacity={0.3} />
                          <stop offset="1" stopColor="#8b5cf6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke={grid} vertical={false} />
                      <XAxis dataKey="day" tickFormatter={shortDay} stroke={axis} fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke={axis} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} width={36} />
                      <Tooltip content={<ChartTip />} />
                      <Area type="monotone" dataKey="Checks" stroke="#3186fc" strokeWidth={2} fill="url(#gChecks)" />
                      <Area type="monotone" dataKey="Visitors" stroke="#8b5cf6" strokeWidth={2} fill="url(#gVis)" />
                      <Area type="monotone" dataKey="Limit hits" stroke="#f59e0b" strokeWidth={1.5} fill="transparent" strokeDasharray="4 4" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card title="Website results">
              {data.statuses.length === 0 ? (
                <Empty text="Nothing yet." />
              ) : (
                <>
                  <div className="relative h-44">
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={data.statuses.map((s) => ({ name: label(s.status), value: n(s.n), key: s.status }))} dataKey="value" innerRadius={52} outerRadius={78} paddingAngle={2} stroke="none">
                          {data.statuses.map((s) => (
                            <Cell key={s.status} fill={STATUS_COLOR[s.status] ?? '#94a3b8'} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-extrabold tabular-nums text-ink-900 dark:text-white">{num(data.site.checks)}</span>
                      <span className="text-[11px] text-ink-500">checks</span>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {data.statuses.map((s) => (
                      <li key={s.status} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-ink-600 dark:text-ink-300">
                          <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s.status] ?? '#94a3b8' }} /> {label(s.status)}
                        </span>
                        <span className="font-semibold tabular-nums text-ink-900 dark:text-white">{num(s.n)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card title="API emails checked per day" className="xl:col-span-2">
              {data.apiDaily.length === 0 ? (
                <Empty text="No API traffic in this period." />
              ) : (
                <div className="h-60">
                  <ResponsiveContainer>
                    <BarChart data={fillDays(data.apiDaily, data.days, { requests: 0, emails: 0, errors: 0, rate_limited: 0 }).map((d) => ({ day: d.day, Emails: n(d.emails), Requests: n(d.requests) }))}>
                      <defs>
                        <linearGradient id="gBar" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" stopColor="#8b5cf6" />
                          <stop offset="1" stopColor="#3186fc" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke={grid} vertical={false} />
                      <XAxis dataKey="day" tickFormatter={shortDay} stroke={axis} fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke={axis} fontSize={11} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
                      <Tooltip content={<ChartTip />} cursor={{ fill: dark ? '#1e293b55' : '#eef2f799' }} />
                      <Bar dataKey="Emails" fill="url(#gBar)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
            <Card title="Top API clients">
              {data.topClients.length === 0 ? (
                <Empty text="No API usage yet." />
              ) : (
                <ul className="space-y-3">
                  {data.topClients.map((c) => {
                    const max = n(data.topClients[0].emails) || 1;
                    return (
                      <li key={c.id}>
                        <button onClick={() => go(`client/${c.id}`)} className="w-full text-left">
                          <div className="flex items-center justify-between text-sm">
                            <span className="truncate font-semibold text-ink-800 hover:text-brand-600 dark:text-ink-100">{c.name}</span>
                            <span className="tabular-nums text-xs text-ink-500">{num(c.emails)}</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
                            <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500" style={{ width: `${(n(c.emails) / max) * 100}%` }} />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card title="Recent website checks" className="xl:col-span-2" pad={false} action={<Btn size="sm" onClick={() => go('checks')}>View all</Btn>}>
              {data.recent.length === 0 ? (
                <Empty text="No checks recorded yet. They appear here as visitors use the live demo." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody>
                      {data.recent.map((r) => (
                        <tr key={r.id} className="border-t border-ink-100 first:border-t-0 dark:border-ink-800">
                          <td className="max-w-[240px] truncate px-5 py-2.5 font-mono text-xs text-ink-800 dark:text-ink-100">{r.email}</td>
                          <td className="px-2 py-2.5">
                            <StatusBadge s={r.status ?? r.outcome} />
                          </td>
                          <td className="hidden px-2 py-2.5 text-xs text-ink-500 sm:table-cell">{label(r.sub_status)}</td>
                          <td className="px-2 py-2.5 font-mono text-xs text-ink-500">{r.ip}</td>
                          <td className="whitespace-nowrap px-5 py-2.5 text-right text-xs text-ink-500">{ago(r.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
            <Card title="Most-checked domains">
              {data.domains.length === 0 ? (
                <Empty text="Nothing yet." />
              ) : (
                <ul className="divide-y divide-ink-100 dark:divide-ink-800">
                  {data.domains.map((d) => (
                    <li key={d.domain} className="flex items-center justify-between py-2 text-sm">
                      <span className="truncate font-mono text-xs text-ink-700 dark:text-ink-200">{d.domain}</span>
                      <span className="font-semibold tabular-nums text-ink-900 dark:text-white">{num(d.n)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
