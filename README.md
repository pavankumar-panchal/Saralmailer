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
| `signupUrl`               | Every "Start Free" / plan button (falls back to the live demo) |
| `loginUrl`                | Navbar **Login** (hidden until set)                        |
| `salesUrl`                | Enterprise **Contact Sales** (falls back to sign-up)       |
| `docsUrl`                 | **Read API Documentation** button and footer link          |
| `blogUrl`, `aboutUrl`, `contactUrl`, `privacyUrl`, `termsUrl` | Footer links |
| `social.linkedin`, `social.youtube` | Footer social icons                              |

Pricing lives in `src/data/pricing.ts`; all other copy in `src/data/content.ts`.
Paid prices are placeholders and are labelled as such on the page.

## Live email validation

Addresses typed into the demo are checked by the SaralMailer validation API
(`relyonmails2.com/email_validation/api/v1/validate`). Browsers can't call that API
directly (no CORS header), and the API key must not ship in a public site, so the page
talks to a small proxy instead: **`server/public-validate.php`**.

The proxy keeps the key in a file outside the web root, only answers this site's origins,
rate-limits each visitor (10/min, 100/day) and strips internal ids from responses.

Install on the API server (Plesk vhost `relyonmails2.com`):

```bash
# from this repo
ssh relyonmails2-server 'mkdir -p httpdocs/saralmailer-api && cat > httpdocs/saralmailer-api/validate.php' < server/public-validate.php
# key file — outside httpdocs, owner-only
ssh relyonmails2-server 'umask 077; cat > .saralmailer_public_key'   # paste the key, then Ctrl-D
```

Then set the endpoint for builds: `VITE_VERIFY_API_URL` in `.github/workflows/deploy.yml`
(`https://relyonmails2.com/saralmailer-api/validate.php`). Without it the demo falls back to
the labelled in-browser simulation.

**Locally** no PHP is needed: put the key in `.env.local` (gitignored) and run `npm run dev`.

```bash
echo 'SARALMAILER_API_KEY=vk_live_…' > .env.local
npm run dev   # /api/validate is forwarded to the API; the key stays in the Node dev server
```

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
  lib/verify.ts           hero → live-demo hand-off
```

### Notes

- **Demo data:** the verification pipeline, hero figures, dashboard and testimonials are
  illustrative and labelled on the page. The pipeline classifies typed addresses in the
  browser; it never contacts a mail server.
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
