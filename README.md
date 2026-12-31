# SaralMailer — landing page

Marketing site for SaralMailer, an email verification and list-cleaning platform.
Built with React 18, TypeScript, Vite 7, Tailwind CSS 3 and framer-motion.

**Live:** https://pavankumar-panchal.github.io/Saralmailer/

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5173
```

| Script              | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Dev server with hot reload                     |
| `npm run build`     | Production build into `dist/`                  |
| `npm run preview`   | Serve the production build locally             |
| `npm run check`     | Lint + type-check (same gate CI runs)          |

## Before launch: fill in real links

All external links live in **`src/config/site.ts`**. Anything left as `null` is hidden
instead of rendered as a dead link:

| Field                     | Used by                                                    |
| ------------------------- | ---------------------------------------------------------- |
| `signupUrl`               | Every "Get API key" / plan button. While `null` they open the on-page **Get API access** form (`#get-access/<plan>`), which emails the request to `contactEmail` |
| `loginUrl`                | Navbar **Log in** → the SaralMailer app login              |
| `contactEmail`            | Access requests, footer contact                            |
| `freeChecksPerDay`, `freeAccountDaily` | Numbers shown in the UI (the proxy enforces the first) |
| `salesUrl`                | Enterprise **Talk to us** (falls back to the access form)  |
| `docsUrl`                 | **Read API Documentation** button and footer link          |
| `blogUrl`, `aboutUrl`, `contactUrl`, `privacyUrl`, `termsUrl` | Footer links |
| `social.linkedin`, `social.youtube` | Footer social icons                              |

Pricing and per-plan API limits live in `src/data/pricing.ts`; all other copy in `src/data/content.ts`.
Paid prices are indicative and say so under the plans.

## Live email validation

Addresses typed into the demo are checked by the SaralMailer validation API. Browsers can't call that API
directly (no CORS header), and the API key must not ship in a public site, so the page
talks to a small proxy instead: **`server/public-validate.php`**.

The proxy keeps the key in a file outside the web root, only answers this site's origins and strips
internal ids from responses. Each visitor IP gets **3 free live checks a day** (reset at midnight IST):
re-checking an address already checked today is free, malformed addresses are free, and checks that fail
upstream are refunded. A burst limit (10/min) stops scripts. The proxy reports the count in
`X-Free-Limit / X-Free-Remaining / X-Free-Reset` headers, which the page shows as a meter; when the checks
are used up the page shows a "get a free account" panel instead of calling the API.

The API address and the limits live in `~/.saralmailer_public.json` on the server (outside the web root,
never in this repo), so they change without editing code:

```json
{ "upstream": "https://<api host>/<path>/v1/validate", "free_per_day": 3, "per_minute": 10, "paused": false }
```

Install on the API server (Plesk vhost `relyonmails2.com`):

```bash
# from this repo
ssh relyonmails2-server 'mkdir -p httpdocs/saralmailer-api && cat > httpdocs/saralmailer-api/validate.php' < server/public-validate.php
# key file — outside httpdocs, owner-only
ssh relyonmails2-server 'umask 077; cat > .saralmailer_public_key'   # paste the key, then Ctrl-D
```

The site calls `/api/demo` on its own domain (see **Security** below); `npm run dev` passes that on to
saralmailer.com, so localhost has the same 3-a-day limit as the live site.

For **unlimited local testing**, put the key and the API address in `.env.local` (gitignored) and point
the page at the dev server's own forwarder — both stay in Node, never in the browser bundle:

```bash
printf 'SARALMAILER_API_KEY=vk_live_…\nSARALMAILER_API_URL=https://<api host>/<path>/v1/validate\n' > .env.local
VITE_VERIFY_API_URL=/api/validate npm run dev
```

## Admin console

`/admin/` (on Pages: `https://pavankumar-panchal.github.io/Saralmailer/admin/`) — sign-in required.

| Page | What it controls |
| --- | --- |
| Overview | Website checks, unique visitors, free-limit hits, API traffic per day, top clients |
| Website checks | Every address checked in the live demo (result, IP, browser, time); filters, CSV export, block an IP |
| API clients & keys | Create clients with a plan preset, edit limits (daily quota, requests/min, bulk size, concurrent jobs), suspend / remove, issue and revoke keys, 30-day usage, recent jobs |
| Website limits | Free checks per visitor per day, burst limit, pause switch, blocked IPs |
| Admins | Owner adds admins (admin = full control, viewer = read only), resets passwords, disables accounts |
| Audit log | Every sign-in and change, with before/after details |

Server side lives next to the proxy: `server/admin-api.php` → `httpdocs/saralmailer-api/admin-api.php`.
It uses the validation API's own database (clients and keys created here work in the API at once) plus
its own `sm_*` tables. One-time setup on the server (reads the DB settings from the app's `.env`, creates
the tables and the first owner account, prints its password once):

```bash
ssh relyonmails2-server 'cat > saralmailer-admin-setup.php && /opt/plesk/php/8.3/bin/php saralmailer-admin-setup.php' < server/admin-setup.php
ssh relyonmails2-server 'cat > httpdocs/saralmailer-api/admin-api.php' < server/admin-api.php
```

Sessions are bearer tokens (sessionStorage, 12 h); failed sign-ins are throttled per IP; every non-GET
request carries a JSON body because the server's firewall rejects empty ones.

## User accounts (`/app/`)

The website's **Log in** opens `/app/`: sign up with an emailed 6-digit code, then single and bulk checks, results as CSV,
and a personal API key. Free accounts get **100 checks a day**. A user is an ordinary API client, so the limit is enforced by
the validation API; an admin raises it in the console under **Users → Change limit**. The admin console is never linked from
the public site.

Server side: `server/user-api.php` (next to `admin-api.php`, which also has to be updated for the Users page). One-time setup,
after `admin-setup.php`:

```bash
ssh relyonmails2-server 'cat > saralmailer-user-setup.php && /opt/plesk/php/8.3/bin/php saralmailer-user-setup.php' < server/user-setup.php
ssh relyonmails2-server 'cat > httpdocs/saralmailer-api/mail-lib.php' < server/mail-lib.php
ssh relyonmails2-server 'cat > httpdocs/saralmailer-api/user-api.php' < server/user-api.php
ssh relyonmails2-server 'cat > httpdocs/saralmailer-api/admin-api.php' < server/admin-api.php
```

`server/mail-lib.php` is uploaded next to the two API files. The mailbox that sends the codes is set in the admin console
under **Code mail (SMTP)** (owner only; saving signs in to the mail server without sending).

## Security

- **Server not named in the browser.** The pages call `/api/account`, `/api/demo` (saralmailer.com) and `/api/admin`
  (admin.saralmailer.com); customers' software calls `saralmailer.com/api/v1/`. The web server passes these on
  (`server/nginx-api-proxy.conf`, `server/nginx-admin-proxy.conf`). The addresses a browser calls are always visible in its
  developer tools; what stays out of sight is where they lead.
- **No direct calls.** With `~/.saralmailer_edge.json` (`{"secret": "…"}`, 0600) on the API server, the three website APIs
  answer only requests carrying that secret. Without the file they are open (local running).
- **Bot check** on sign-up, sign-in, password reset, admin sign-in and the live demo: a signed, single-use proof-of-work
  puzzle (`server/guard.php`, `src/lib/proof.ts`), plus a hidden trap field. It makes scripted abuse expensive; it does
  not prove a visitor is a person.
- **Accounts:** throwaway mail domains and common passwords are refused, at most 5 new accounts a day per network, a mail
  is sent when a password changes, and a user can sign out every other device.
- **Browser policy:** `server/nginx-security-headers.conf` (`npm test` checks its script hashes).

Upload `server/guard.php` and `server/disposable-domains.txt` next to the API files. Set `"public_api":
"https://saralmailer.com/api/v1"` in `~/.saralmailer_users.json` so new API keys show the public address.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: install → lint → type-check →
build → publish to GitHub Pages. A lint or type error blocks the deploy.
The Pages base path (`/Saralmailer/`) is set through `VITE_BASE` in that workflow;
local builds use `/`.

## Project layout

```
src/
  config/site.ts          external links (edit before launch)
  data/                   page copy and pricing
  components/
    layout/               navbar, footer, logo
    sections/             one file per page section
    fx/                   visual effects (aurora, spotlight, tilt, magnet, …)
    ui/                   shared primitives (button, headings, error boundary)
  hooks/                  theme, count-up, media/in-view helpers
  components/svg/         hand-built SVG art (quota ring, key, limit, status emblems, journey line)
  components/ui/AccessDialog.tsx   "Get API access" request form
  lib/validateApi.ts      live checks + free-check quota store
```

### Notes

- **Live checker:** the hero is the checker — typed addresses are checked live; the sample chips replay simulated runs (labelled
  "sample replay") and never use free checks. The results dashboard uses labelled sample data.
- **Performance:** effects pause offscreen and respect `prefers-reduced-motion`; pointer
  effects are disabled on touch devices. The chart library is lazy-loaded.
- **Resilience:** each section sits in an error boundary, so one failing section can't
  blank the page.

## Backup

The site as it was before the 2 Dec 2026 cleanup is kept on branch
`backup/2026-12-02-before-cleanup`. To restore it:

```bash
git checkout main
git reset --hard backup/2026-12-02-before-cleanup
git push --force-with-lease origin main   # redeploys the old version
```
