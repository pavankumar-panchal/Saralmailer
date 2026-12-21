import { ArrowRight } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { Reveal } from '../ui/Reveal';
import { StatusEmblem, type EmblemKind } from '../svg/Art';

type Guide = {
  kind: EmblemKind;
  title: string;
  text: string;
  action: string;
  actionCls: string;
  subs: string[];
};

/** Mirrors the API's status / sub_status values, so the page and the JSON speak the same language. */
const GUIDE: Guide[] = [
  {
    kind: 'valid',
    title: 'Valid',
    text: 'The mail server confirmed the mailbox exists and accepts mail.',
    action: 'Send',
    actionCls: 'text-success-700 bg-success-50 border-success-200 dark:text-success-300 dark:bg-success-900/30 dark:border-success-800',
    subs: [],
  },
  {
    kind: 'risky',
    title: 'Risky',
    text: 'Probably deliverable, but something is off — often a typo in the domain.',
    action: 'Fix, then send',
    actionCls: 'text-warning-700 bg-warning-50 border-warning-200 dark:text-warning-300 dark:bg-warning-900/30 dark:border-warning-800',
    subs: ['typo_domain', 'catch_all', 'mailbox_full'],
  },
  {
    kind: 'do_not_mail',
    title: 'Do not mail',
    text: 'The inbox may exist, but mailing it hurts you: throwaway or shared inboxes.',
    action: 'Suppress',
    actionCls: 'text-fuchsia-700 bg-fuchsia-50 border-fuchsia-200 dark:text-fuchsia-300 dark:bg-fuchsia-900/30 dark:border-fuchsia-800',
    subs: ['disposable', 'role_based'],
  },
  {
    kind: 'invalid',
    title: 'Invalid',
    text: 'It will bounce: no such mailbox, a dead domain or a broken address.',
    action: 'Remove',
    actionCls: 'text-danger-700 bg-danger-50 border-danger-200 dark:text-danger-300 dark:bg-danger-900/30 dark:border-danger-800',
    subs: ['mailbox_not_found', 'hard_bounced', 'no_dns_entries', 'failed_syntax_check'],
  },
  {
    kind: 'unknown',
    title: 'Unknown',
    text: 'The server did not give a clear answer in time, or it hides its mailboxes.',
    action: 'Retry later',
    actionCls: 'text-ink-700 bg-ink-100 border-ink-200 dark:text-ink-200 dark:bg-ink-800 dark:border-ink-700',
    subs: ['timeout', 'greylisted'],
  },
];

export function ResultGuide() {
  return (
    <section id="results-guide" className="relative scroll-mt-16 py-20 lg:py-24">
      <div className="section-shell">
        <Reveal>
          <SectionHeading
            eyebrow="Result guide"
            title="Every answer tells you what to do next"
            description="Each check ends in one of five statuses, with a reason code you can filter on — the same values the API returns."
          />
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {GUIDE.map((g, i) => (
            <Reveal key={g.kind} delay={i * 0.06} className="h-full">
              <article className="group relative flex h-full flex-col rounded-3xl border border-ink-200/80 dark:border-ink-800 bg-white dark:bg-ink-900 p-5 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-start justify-between">
                  <div className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
                    <StatusEmblem kind={g.kind} size={52} />
                  </div>
                  <code className="rounded-md bg-ink-100 dark:bg-ink-800 px-1.5 py-0.5 font-mono text-[10px] text-ink-600 dark:text-ink-300">"{g.kind}"</code>
                </div>
                <h3 className="mt-4 text-lg font-bold text-ink-900 dark:text-white">{g.title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-500 dark:text-ink-400">{g.text}</p>
                <div className="mt-4 flex min-h-[20px] flex-wrap gap-1.5">
                  {g.subs.length === 0 && <span className="text-[11px] text-ink-400 dark:text-ink-500">no reason code — it's good</span>}
                  {g.subs.map((s) => (
                    <span key={s} className="rounded-md border border-ink-200 dark:border-ink-700 px-1.5 py-0.5 font-mono text-[10px] text-ink-500 dark:text-ink-400">
                      {s}
                    </span>
                  ))}
                </div>
                <div className={`mt-4 inline-flex items-center gap-1.5 self-start rounded-full border px-3 py-1 text-xs font-bold ${g.actionCls}`}>
                  <ArrowRight className="h-3.5 w-3.5" /> {g.action}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
