import { Fragment, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Check, Copy, Gauge, KeyRound, Layers, Lock, SpellCheck } from 'lucide-react';
import { Reveal } from '../ui/Reveal';
import { DotGrid } from '../fx/DotGrid';
import { DecryptedText } from '../fx/DecryptedText';
import { externalProps, signupHref, site } from '@/config/site';

/* ───────────────────────── tiny highlighter (no dependency) ───────────────────────── */

const TOKEN =
  /(^\s*#.*|\s\/\/.*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b(const|await|async|import|from|if|print|true|false|null|None|True|False|json_encode|json_decode|curl_init|curl_setopt_array|curl_exec|requests|fetch|method|headers|body|timeout|json)\b|(\$\w+|-[A-Za-z]\b|-X\b|-H\b|-d\b|-F\b)|(\b\d+\b)/g;

function Code({ code, json }: { code: string; json?: boolean }) {
  return (
    <pre className="scrollbar-thin overflow-x-auto font-mono text-[12.5px] leading-[1.7]">
      {code.split('\n').map((line, i) => {
        const parts: { t: string; c?: string }[] = [];
        let last = 0;
        if (json) {
          const re = /("(?:[^"\\]|\\.)*")(\s*:)?|(\btrue\b|\bfalse\b|\bnull\b)|(-?\d+)/g;
          let m: RegExpExecArray | null;
          while ((m = re.exec(line))) {
            if (m.index > last) parts.push({ t: line.slice(last, m.index) });
            if (m[1] !== undefined) {
              parts.push({ t: m[1], c: m[2] ? 'text-sky-300' : 'text-emerald-300' });
              if (m[2]) parts.push({ t: m[2] });
            } else parts.push({ t: m[0], c: 'text-amber-300' });
            last = m.index + m[0].length;
          }
        } else {
          let m: RegExpExecArray | null;
          TOKEN.lastIndex = 0;
          while ((m = TOKEN.exec(line))) {
            if (m.index > last) parts.push({ t: line.slice(last, m.index) });
            const c = m[1] ? 'text-ink-500 italic' : m[2] ? 'text-emerald-300' : m[3] ? 'text-accent-300' : m[4] ? 'text-sky-300' : 'text-amber-300';
            parts.push({ t: m[0], c });
            last = m.index + m[0].length;
          }
        }
        if (last < line.length) parts.push({ t: line.slice(last) });
        return (
          <div key={i} className="flex">
            <span className="w-7 shrink-0 select-none pr-3 text-right text-ink-600">{i + 1}</span>
            <span className="whitespace-pre text-ink-200">
              {parts.map((p, j) => (
                <span key={j} className={p.c}>
                  {p.t}
                </span>
              ))}
            </span>
          </div>
        );
      })}
    </pre>
  );
}

/* ───────────────────────── real API examples ───────────────────────── */

/* The real base URL is issued with the API key (dashboard), so the public page never shows
   server paths: examples read it from SARALMAILER_API, the way they read the key. */
const LANGS = {
  cURL: `# base URL and key come with your account
curl -X POST "$SARALMAILER_API/v1/validate" \\
  -H "Authorization: Bearer $SARALMAILER_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email": "priya@gmail.com"}'`,
  JavaScript: `const res = await fetch(\`\${process.env.SARALMAILER_API}/v1/validate\`, {
  method: 'POST',
  headers: {
    Authorization: \`Bearer \${process.env.SARALMAILER_KEY}\`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ email: 'priya@gmail.com' }),
});
const result = await res.json();
if (result.status === 'valid') { /* safe to send */ }`,
  Python: `import os, requests

r = requests.post(
    f"{os.environ['SARALMAILER_API']}/v1/validate",
    headers={"Authorization": f"Bearer {os.environ['SARALMAILER_KEY']}"},
    json={"email": "priya@gmail.com"},
    timeout=30,
)
result = r.json()
print(result["status"], result.get("did_you_mean"))`,
  PHP: `$ch = curl_init(getenv('SARALMAILER_API') . '/v1/validate');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . getenv('SARALMAILER_KEY'),
        'Content-Type: application/json',
    ],
    CURLOPT_POSTFIELDS => json_encode(['email' => 'priya@gmail.com']),
]);
$result = json_decode(curl_exec($ch), true);`,
  'Bulk CSV': `# 1. upload a list (CSV / TXT) — answers 202 with a job id
curl -X POST "$SARALMAILER_API/v1/bulk" \\
  -H "Authorization: Bearer $SARALMAILER_KEY" \\
  -F "file=@contacts.csv"

# 2. poll progress
curl "$SARALMAILER_API/v1/bulk/bulk_7f3c…" -H "Authorization: Bearer $SARALMAILER_KEY"

# 3. download the results as CSV
curl "$SARALMAILER_API/v1/bulk/bulk_7f3c…/results?format=csv" \\
  -H "Authorization: Bearer $SARALMAILER_KEY" -o results.csv`,
} as const;
type Lang = keyof typeof LANGS;

/* Real answers from the API (ids shortened). */
const RESPONSES = {
  valid: `{
  "id": "val_150bc4808f8f…",
  "email": "priya@gmail.com",
  "result": "valid",
  "status": "valid",
  "sub_status": "",
  "confidence": 95,
  "domain": "gmail.com",
  "mx_found": true,
  "mx_record": "gmail-smtp-in.l.google.com",
  "smtp_provider": "google",
  "free_email": true
}`,
  typo: `{
  "id": "val_c67137a5f1ea…",
  "email": "john@gmial.com",
  "result": "invalid",
  "status": "risky",
  "sub_status": "typo_domain",
  "confidence": 40,
  "domain": "gmial.com",
  "typo_domain": true,
  "did_you_mean": "john@gmail.com"
}`,
  disposable: `{
  "id": "val_e818397b299f…",
  "email": "test@mailinator.com",
  "result": "invalid",
  "status": "do_not_mail",
  "sub_status": "disposable",
  "confidence": 90,
  "domain": "mailinator.com",
  "mx_found": true,
  "smtp_provider": "mailinator"
}`,
} as const;
type Resp = keyof typeof RESPONSES;
const RESP_LABEL: Record<Resp, string> = { valid: 'Valid', typo: 'Typo caught', disposable: 'Disposable' };

const ENDPOINTS: { m: 'GET' | 'POST' | 'DELETE'; path: string; text: string }[] = [
  { m: 'POST', path: '/v1/validate', text: 'Check one address — waits up to 25 s for the final answer' },
  { m: 'GET', path: '/v1/validate/{id}', text: 'Pick up a check that was still running' },
  { m: 'POST', path: '/v1/bulk', text: 'Submit a list: file upload, JSON array or raw CSV' },
  { m: 'GET', path: '/v1/bulk/{id}', text: 'Job progress and counts' },
  { m: 'GET', path: '/v1/bulk/{id}/results', text: 'Results as paged JSON or ?format=csv' },
  { m: 'DELETE', path: '/v1/bulk/{id}', text: 'Stop a running job; unused checks are refunded' },
  { m: 'GET', path: '/v1/usage', text: 'Your limits, today’s usage and 30-day history' },
];

const METHOD_CLS = {
  GET: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  POST: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  DELETE: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

const POINTS = [
  { icon: KeyRound, title: 'Your own keys', text: 'Send as “Authorization: Bearer” or “X-API-Key”. Keys are stored hashed and can be revoked at once.' },
  { icon: Gauge, title: 'Limits you can see', text: 'Every answer carries X-RateLimit-* headers; /usage shows your quota and what is left today.' },
  { icon: Layers, title: 'Bulk without babysitting', text: 'Upload a list, poll one job, download a CSV. Stopping a job refunds the checks not yet used.' },
  { icon: SpellCheck, title: 'Answers you can act on', text: 'status, sub_status, confidence and a “did_you_mean” fix for typo domains.' },
];

export function Developers() {
  const [lang, setLang] = useState<Lang>('cURL');
  const [resp, setResp] = useState<Resp>('valid');
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (what: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(what);
    window.setTimeout(() => setCopied(null), 1600);
  };

  return (
    <section id="developers" className="relative scroll-mt-16 overflow-hidden bg-ink-950 py-20 lg:py-28 dark:border-y dark:border-ink-800">
      <DotGrid className="[mask-image:radial-gradient(ellipse_75%_70%_at_50%_45%,black,transparent)]" />
      <div aria-hidden className="absolute -top-32 right-0 h-[420px] w-[620px] rounded-full bg-accent-900/40 blur-3xl" />
      <div aria-hidden className="absolute -bottom-40 -left-20 h-[380px] w-[520px] rounded-full bg-brand-900/30 blur-3xl" />

      <div className="section-shell relative">
        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-800 bg-brand-950/60 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-brand-300">
                For developers
              </span>
              <h2 className="mt-5 text-3xl/[1.2] sm:text-4xl/[1.15] lg:text-[2.75rem]/[1.15] font-bold tracking-tight text-white">
                Built for Developers. <DecryptedText text="Ready for Scale." className="text-gradient-flow" />
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-ink-400">
                One REST API for single checks, bulk lists and usage. Authenticate with your key, read{' '}
                <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-[0.85em] text-ink-200">status</code> — done.
              </p>
            </Reveal>

            <Reveal delay={0.08}>
              <ul className="mt-8 grid gap-5 sm:grid-cols-2">
                {POINTS.map((f) => (
                  <li key={f.title} className="flex gap-3.5">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-800/60 bg-gradient-to-br from-brand-600/30 to-accent-600/30 text-brand-300">
                      <f.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-white">{f.title}</div>
                      <div className="mt-0.5 text-[13px] leading-relaxed text-ink-400">{f.text}</div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-9 flex flex-wrap gap-3">
                <a
                  href={signupHref('free')}
                  className="group inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-ink-950 transition hover:bg-ink-100 active:scale-[0.98]"
                >
                  <KeyRound className="h-4 w-4" /> Get your API key
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                {site.docsUrl && (
                  <a
                    href={site.docsUrl}
                    {...externalProps(site.docsUrl)}
                    className="inline-flex items-center gap-2 rounded-xl border border-ink-700 px-5 py-3 text-sm font-semibold text-white transition hover:border-ink-500"
                  >
                    <BookOpen className="h-4 w-4" /> Read the docs
                  </a>
                )}
              </div>
            </Reveal>
          </div>

          {/* code panel */}
          <Reveal delay={0.12}>
            <div className="relative">
              <div aria-hidden className="absolute -inset-3 rounded-[1.75rem] bg-gradient-brand-soft opacity-70 blur-xl" />
              <div className="relative overflow-hidden rounded-2xl border border-ink-700/80 bg-ink-900/90 shadow-glass backdrop-blur-xl">
                {/* request */}
                <div className="flex items-center justify-between gap-2 border-b border-ink-700/70 px-3 py-2">
                  <div className="scrollbar-thin flex gap-1 overflow-x-auto" role="tablist" aria-label="Request example language">
                    {(Object.keys(LANGS) as Lang[]).map((l) => (
                      <button
                        key={l}
                        role="tab"
                        aria-selected={lang === l}
                        onClick={() => setLang(l)}
                        className={`relative whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${lang === l ? 'text-white' : 'text-ink-400 hover:text-ink-200'}`}
                      >
                        {lang === l && <motion.span layoutId="dev-lang" className="absolute inset-0 rounded-lg bg-ink-800" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                        <span className="relative">{l}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => copy('req', LANGS[lang])}
                    aria-label="Copy request example"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs text-ink-400 transition-colors hover:text-white"
                  >
                    {copied === 'req' ? <Check className="h-3.5 w-3.5 text-success-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied === 'req' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="min-h-[214px] px-4 py-4">
                  <Code code={LANGS[lang]} />
                </div>

                {/* response */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-y border-ink-700/70 bg-ink-950/40 px-3 py-2">
                  <span className="inline-flex items-center gap-2 px-1 text-xs font-semibold text-ink-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-success-400" /> 200 OK · application/json
                  </span>
                  <div className="flex gap-1" role="tablist" aria-label="Example response">
                    {(Object.keys(RESPONSES) as Resp[]).map((r) => (
                      <button
                        key={r}
                        role="tab"
                        aria-selected={resp === r}
                        onClick={() => setResp(r)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                          resp === r ? 'border-accent-500/60 bg-accent-500/15 text-accent-200' : 'border-ink-700 text-ink-400 hover:text-ink-200'
                        }`}
                      >
                        {RESP_LABEL[r]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="min-h-[250px] px-4 py-4">
                  <Code code={RESPONSES[resp]} json />
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* endpoint reference */}
        <Reveal delay={0.1}>
          <div className="mt-14 overflow-hidden rounded-2xl border border-ink-800 bg-ink-900/60 backdrop-blur">
            <div className="flex flex-col gap-1 border-b border-ink-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm font-semibold text-white">API reference · v1</div>
              <a
                href={signupHref('free')}
                className="inline-flex items-center gap-2 self-start text-xs text-ink-400 transition hover:text-white sm:self-auto"
              >
                <Lock className="h-3.5 w-3.5" /> Base URL and keys are issued with your account
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <dl className="grid divide-y divide-ink-800 md:grid-cols-2 md:divide-y-0">
              {ENDPOINTS.map((e, i) => (
                <Fragment key={e.m + e.path}>
                  <div className={`flex items-start gap-3 px-5 py-3.5 ${i % 2 === 0 ? 'md:border-r md:border-ink-800' : ''} ${i >= 2 ? 'md:border-t md:border-ink-800' : ''}`}>
                    <span className={`mt-0.5 w-[58px] shrink-0 rounded-md border px-1.5 py-0.5 text-center font-mono text-[10px] font-bold ${METHOD_CLS[e.m]}`}>{e.m}</span>
                    <div className="min-w-0">
                      <dt className="font-mono text-[13px] text-white">{e.path}</dt>
                      <dd className="text-xs text-ink-400">{e.text}</dd>
                    </div>
                  </div>
                </Fragment>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
