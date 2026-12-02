import { lazy, Suspense, useEffect, useState } from 'react';
import { Download, Activity, CircleDot } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';
import { useCountUp } from '@/hooks/useCountUp';

const StatusDonut = lazy(() => import('./StatusDonut'));

const data = [
  { name: 'Valid', value: 42500, color: '#10b981' },
  { name: 'Invalid', value: 3500, color: '#ef4444' },
  { name: 'Risky', value: 2500, color: '#f59e0b' },
  { name: 'Unknown', value: 1500, color: '#94a3b8' },
];

const activity = [
  { email: 'campaign-q3-final.csv', detail: '10,000 rows · 84% valid', time: '2 min ago', tone: 'text-success-600 dark:text-success-400' },
  { email: 'newsletter-october.csv', detail: '25,000 rows · 91% valid', time: '1 hr ago', tone: 'text-success-600 dark:text-success-400' },
  { email: 'crm-sync-leads.csv', detail: '8,200 rows · 2 risky domains flagged', time: '3 hrs ago', tone: 'text-warning-600 dark:text-warning-400' },
  { email: 'webinar-signups.csv', detail: '6,800 rows · 430 disposable removed', time: 'Yesterday', tone: 'text-danger-600 dark:text-danger-400' },
];

/** Builds the sample report as CSV in the browser and hands it to the visitor as a download. */
function downloadSampleReport() {
  const total = data.reduce((n, d) => n + d.value, 0);
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [
    ['SaralMailer sample list-health report (illustrative data)'],
    [],
    ['Status', 'Count', 'Share'],
    ...data.map((d) => [d.name, d.value, `${((d.value / total) * 100).toFixed(1)}%`]),
    ['Total', total, '100%'],
    [],
    ['Recent job', 'Summary', 'When'],
    ...activity.map((a) => [a.email, a.detail, a.time]),
  ];
  const csv = rows.map((r) => r.map(esc).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'saralmailer-sample-report.csv' });
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function AnimatedTotal() {
  const { value, ref } = useCountUp(50000, 2000);
  return <span ref={ref}>{value.toLocaleString('en-IN')}</span>;
}

function ProcessBar() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 2400);
      setPct(Math.round(p * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div>
      <div className="flex justify-between text-xs font-medium text-ink-500 dark:text-ink-400 mb-1.5">
        <span>Processing progress</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-800 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500 transition-[width] duration-100" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ResultsDashboard() {
  const total = 50000;
  const valid = 42500;

  return (
    <section id="dashboard" className="py-20 lg:py-28 bg-ink-50/70 dark:bg-ink-900/60 border-y border-ink-200/60 dark:border-ink-800/70">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="Results dashboard"
            title="See your list health at a glance"
            description="A premium verification dashboard with distribution charts, activity history and one-click clean-list exports. All values shown are illustrative sample data."
          />
        </Reveal>

        <Reveal delay={0.12} className="mt-14">
          <div className="rounded-3xl border border-ink-200/80 dark:border-ink-700/80 bg-white dark:bg-ink-900 shadow-lift overflow-hidden">
            {/* header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-200/70 dark:border-ink-700/70 px-6 py-5">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-ink-500 dark:text-ink-400">Verification overview</h3>
                <p className="text-xs text-ink-500 dark:text-ink-400 mt-0.5">Sample dataset — list-health-report.csv</p>
              </div>
              <button
                type="button"
                onClick={downloadSampleReport}
                className="inline-flex items-center gap-2 rounded-xl bg-ink-900 dark:bg-white px-4 py-2 text-sm font-semibold text-white dark:text-ink-900 hover:opacity-90 active:scale-[0.98] transition"
              >
                <Download className="h-4 w-4" />
                Download sample report
              </button>
            </div>

            <div className="grid gap-8 p-6 lg:grid-cols-5">
              {/* donut */}
              <div className="lg:col-span-2 flex flex-col items-center">
                <div className="relative h-56 w-56">
                  <Suspense
                    fallback={<div aria-hidden className="h-full w-full rounded-full border-[31px] border-ink-100 dark:border-ink-800" />}
                  >
                    <StatusDonut data={data} />
                  </Suspense>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-extrabold text-ink-900 dark:text-white">
                      <AnimatedTotal />
                    </span>
                    <span className="text-xs text-ink-500 dark:text-ink-400">Total emails</span>
                  </div>
                </div>
                <div className="mt-2 text-center">
                  <div className="text-2xl font-bold text-success-600 dark:text-success-400">
                    {((valid / total) * 100).toFixed(1)}%
                  </div>
                  <div className="text-xs text-ink-500 dark:text-ink-400">verification pass rate</div>
                </div>
              </div>

              {/* right column */}
              <div className="lg:col-span-3 flex flex-col gap-6">
                {/* status distribution */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wide text-ink-500 dark:text-ink-400 mb-3">Email status distribution</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {data.map((d) => (
                      <div key={d.name} className="rounded-xl border border-ink-200/70 dark:border-ink-700/70 p-3">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-ink-500 dark:text-ink-400">
                          <CircleDot className="h-3 w-3" style={{ color: d.color }} />
                          {d.name}
                        </div>
                        <div className="mt-1 text-lg font-bold text-ink-900 dark:text-white">{d.value.toLocaleString('en-IN')}</div>
                        <div className="text-[11px] text-ink-500 dark:text-ink-400">{((d.value / total) * 100).toFixed(1)}%</div>
                      </div>
                    ))}
                  </div>
                </div>

                <ProcessBar />

                {/* recent activity */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Activity className="h-4 w-4 text-brand-500" />
                    <h4 className="text-xs font-bold uppercase tracking-wide text-ink-500 dark:text-ink-400">Recent verification activity</h4>
                  </div>
                  <ul className="space-y-2">
                    {activity.map((a) => (
                      <li
                        key={a.email}
                        className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-ink-200/70 dark:border-ink-700/70 px-4 py-2.5 text-sm"
                      >
                        <span className="font-mono text-xs font-semibold text-ink-800 dark:text-ink-100">{a.email}</span>
                        <span className={`text-xs ${a.tone}`}>{a.detail}</span>
                        <span className="ml-auto text-xs text-ink-500 dark:text-ink-400">{a.time}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
