import { useState } from 'react';
import { BookOpen, KeyRound, BarChart3, Workflow, Copy, Check } from 'lucide-react';
import { Reveal } from '../ui/Reveal';
import { DotGrid } from '../fx/DotGrid';
import { DecryptedText } from '../fx/DecryptedText';
import { externalProps, site } from '@/config/site';

type Token = { text: string; cls?: string };

/** Minimal tokenizer for the JSON response — avoids a highlighting dependency. */
function JsonBlock({ code }: { code: string }) {
  const lines = code.split('\n');
  return (
    <pre className="scrollbar-thin overflow-x-auto text-[13px] leading-relaxed font-mono">
      {lines.map((line, i) => {
        const tokens: Token[] = [];
        // naive JSON token coloring
        const re = /("(?:[^"\\]|\\.)*")(\s*:)?|(\btrue\b|\bfalse\b|\bnull\b)|(-?\d+)/g;
        let m: RegExpExecArray | null;
        let last = 0;
        while ((m = re.exec(line))) {
          if (m.index > last) tokens.push({ text: line.slice(last, m.index) });
          if (m[1] !== undefined) {
            tokens.push({ text: m[1], cls: m[2] ? 'text-sky-300' : 'text-emerald-300' });
            if (m[2]) tokens.push({ text: m[2] });
          } else if (m[3]) {
            tokens.push({ text: m[3], cls: 'text-amber-300' });
          } else if (m[4]) {
            tokens.push({ text: m[4], cls: 'text-amber-300' });
          }
          last = m.index + m[0].length;
        }
        if (last < line.length) tokens.push({ text: line.slice(last) });
        return (
          <div key={i} className="flex">
            <span className="w-8 select-none text-right pr-4 text-ink-600">{i + 1}</span>
            <span className="text-ink-200">
              {tokens.map((t, j) => (
                <span key={j} className={t.cls}>{t.text}</span>
              ))}
            </span>
          </div>
        );
      })}
    </pre>
  );
}

const tabs = [
  { id: 'response', label: 'Response' },
  { id: 'request', label: 'Request' },
  { id: 'keys', label: 'API Keys' },
] as const;

const requestSnippet = `curl "https://api.saralmailer.com/v1/verify?email=user@example.com" \\
  -H "Authorization: Bearer YOUR_API_KEY"`;

const responseSnippet = `{
  "email": "user@example.com",
  "status": "valid",
  "disposable": false,
  "role": false,
  "mx": true
}`;

export function Developers() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('response');
  const [copied, setCopied] = useState(false);

  const copy = () => {
    const text = tab === 'response' ? responseSnippet : tab === 'request' ? requestSnippet : 'sk-live-•••• •••• •••• ••••';
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section id="developers" className="relative overflow-hidden bg-ink-950 py-20 lg:py-28 dark:border-y dark:border-ink-800">
      <DotGrid className="[mask-image:radial-gradient(ellipse_75%_70%_at_50%_45%,black,transparent)]" />
      <div aria-hidden className="absolute -top-32 right-0 h-[420px] w-[620px] rounded-full bg-accent-900/40 blur-3xl" />

      <div className="section-shell relative">
        <div className="grid gap-14 lg:grid-cols-2 lg:items-center">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-800 bg-brand-950/60 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-brand-300">
                For developers
              </span>
              <h2 className="mt-5 text-3xl/[1.2] sm:text-4xl/[1.15] lg:text-[2.75rem]/[1.15] font-bold tracking-tight text-white">
                Built for Developers. <DecryptedText text="Ready for Scale." className="text-gradient-flow" />
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-ink-400">
                One endpoint, predictable JSON and clear status values. Verify addresses in real time
                from any stack — signup forms, apps, or internal tooling.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <ul className="mt-8 space-y-4">
                {[
                  { icon: BookOpen, title: 'API documentation', text: 'Full reference for endpoints, parameters and response codes.' },
                  { icon: KeyRound, title: 'API key management', text: 'Create, rotate and revoke keys from the dashboard.' },
                  { icon: BarChart3, title: 'Usage analytics', text: 'Track verification volume and per-key consumption over time.' },
                  { icon: Workflow, title: 'Integration workflow', text: 'Authenticate, verify, read the status field — you are done.' },
                ].map((f) => (
                  <li key={f.title} className="flex gap-4">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600/30 to-accent-600/30 border border-brand-800/60 text-brand-300">
                      <f.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-white">{f.title}</div>
                      <div className="text-sm text-ink-400">{f.text}</div>
                    </div>
                  </li>
                ))}
              </ul>

              {site.docsUrl && (
                <a
                  href={site.docsUrl}
                  {...externalProps(site.docsUrl)}
                  className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-ink-950 transition hover:bg-ink-100 active:scale-[0.98]"
                >
                  <BookOpen className="h-4 w-4" />
                  Read API Documentation
                </a>
              )}
            </Reveal>
          </div>

          {/* code panel */}
          <Reveal delay={0.15}>
            <div className="relative">
              <div aria-hidden className="absolute -inset-3 rounded-[1.75rem] bg-gradient-brand-soft blur-xl opacity-70" />
              <div className="relative rounded-2xl border border-ink-700/80 bg-ink-900/90 backdrop-blur-xl shadow-glass overflow-hidden">
                <div className="flex items-center justify-between border-b border-ink-700/70 px-4 py-2.5">
                  <div className="flex gap-1">
                    {tabs.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          tab === t.id ? 'bg-ink-800 text-white' : 'text-ink-400 hover:text-ink-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button onClick={copy} aria-label="Copy code" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-ink-400 hover:text-white transition-colors">
                    {copied ? <Check className="h-3.5 w-3.5 text-success-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <div className="p-5 min-h-[240px]">
                  {tab === 'response' && (
                    <>
                      <div className="mb-3 text-xs font-semibold text-ink-400">200 OK · application/json</div>
                      <JsonBlock code={responseSnippet} />
                    </>
                  )}
                  {tab === 'request' && (
                    <>
                      <div className="mb-3 text-xs font-semibold text-ink-400">GET /v1/verify?email=user@example.com</div>
                      <pre className="scrollbar-thin overflow-x-auto text-[13px] leading-relaxed font-mono text-ink-200">
                        {requestSnippet.split(/(-H\s+"Authorization[^"]*")/).map((part, i) =>
                          part.startsWith('-H') ? (
                            <span key={i} className="text-accent-300">{part}</span>
                          ) : (
                            <span key={i}>{part}</span>
                          )
                        )}
                      </pre>
                    </>
                  )}
                  {tab === 'keys' && (
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between rounded-xl border border-ink-700 px-4 py-3">
                        <DecryptedText text="sk-live-•••• •••• •••• 4f2a" className="font-mono text-xs text-ink-200" />
                        <span className="rounded-full bg-success-900/60 border border-success-700 px-2.5 py-0.5 text-xs font-semibold text-success-300">Active</span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl border border-ink-700 px-4 py-3">
                        <span className="font-mono text-xs text-ink-400">sk-test-•••• •••• •••• 91cd</span>
                        <span className="rounded-full bg-ink-800 border border-ink-600 px-2.5 py-0.5 text-xs font-semibold text-ink-300">Test key</span>
                      </div>
                      <div className="pt-1">
                        <div className="flex justify-between text-xs text-ink-400 mb-1.5">
                          <span>Monthly usage — 12,480 / 50,000 verifications</span>
                          <span>25%</span>
                        </div>
                        <div className="h-2 rounded-full bg-ink-800 overflow-hidden">
                          <div className="h-full w-1/4 rounded-full bg-gradient-to-r from-brand-500 to-accent-500" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
