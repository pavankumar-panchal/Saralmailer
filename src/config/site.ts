/**
 * Site-wide links and contact details — the ONE place to edit before launch.
 *
 * Any value left as `null` is treated as "not available yet":
 *   • footer links and social icons with `null` are hidden (no dead links)
 *   • the Login button is hidden while `loginUrl` is null
 *   • sign-up CTAs open the on-page "Get API access" request form until `signupUrl` is set
 *   • "Read API documentation" is hidden while `docsUrl` is null
 */
export type SiteConfig = {
  name: string;
  /** Public URL of this landing page (canonical / social sharing). */
  url: string;
  /**
   * Public proxy for live email validation (GET ?email=…). It holds the API key
   * server-side and only answers this site's origin. null = demo stays a simulation.
   */
  verifyApiUrl: string | null;
  /** Free live checks a visitor gets per day on this page (enforced by the proxy; shown in the UI). */
  freeChecksPerDay: number;
  /** Daily checks on a free account (shown in CTAs; set per account by an admin). */
  freeAccountDaily: number;
  /** Where access requests and support mail go. */
  contactEmail: string;
  /** Admin panel API (admin/index.html). */
  adminApiUrl: string;
  /** User accounts API (app/index.html). */
  userApiUrl: string;
  /** Web-app sign-up page, e.g. "https://app.saralmailer.com/signup". */
  signupUrl: string | null;
  /** Web-app login page, e.g. "https://app.saralmailer.com/login". */
  loginUrl: string | null;
  /** Where "Contact Sales" goes — a page URL or "mailto:sales@…". Falls back to signup. */
  salesUrl: string | null;
  /** Full API documentation. */
  docsUrl: string | null;
  blogUrl: string | null;
  aboutUrl: string | null;
  contactUrl: string | null;
  privacyUrl: string | null;
  termsUrl: string | null;
  social: {
    linkedin: string | null;
    youtube: string | null;
  };
};

// The three API addresses are on the site's own domain: its web server passes them on (server/nginx-api-proxy.conf), so the
// server doing the work is never named in the browser. Local running overrides them in .env.development.local.
export const site: SiteConfig = {
  name: 'SaralMailer',
  url: 'https://saralmailer.com/',
  verifyApiUrl: import.meta.env.VITE_VERIFY_API_URL || '/api/demo',
  adminApiUrl: import.meta.env.VITE_ADMIN_API_URL || '/api/admin',
  userApiUrl: import.meta.env.VITE_USER_API_URL || '/api/account',
  freeChecksPerDay: 3,
  freeAccountDaily: 100,
  contactEmail: 'support@relyonmails2.com',
  // users sign up and sign in at /app/ (the admin console is a separate address, never linked from here)
  signupUrl: `${import.meta.env.BASE_URL}app/#/signup`,
  loginUrl: import.meta.env.VITE_LOGIN_URL || `${import.meta.env.BASE_URL}app/`,
  salesUrl: null,
  docsUrl: null,
  blogUrl: null,
  aboutUrl: null,
  contactUrl: null,
  privacyUrl: null,
  termsUrl: null,
  social: {
    linkedin: null,
    youtube: null,
  },
};

/** Hash that opens the "Get API access" dialog; `#get-access/<plan>` pre-selects a plan. */
export const ACCESS_HASH = '#get-access';

/** Whether this browser holds a sign-in to the account area (same site, so the website can see it). */
export const signedIn = () => {
  try {
    return !!localStorage.getItem('sm-user-token');
  } catch {
    return false;
  }
};

/**
 * Free and paid plans are signed up for directly (a paid one goes on to the Plans page); Enterprise is asked for with the
 * request form. Someone already signed in goes into their account instead: to their API key, or to the plans.
 */
export const signupHref = (plan?: string) => {
  if (plan === 'enterprise') return `${ACCESS_HASH}/enterprise`;
  const paid = !!plan && plan !== 'free';
  if (site.loginUrl && signedIn()) return `${site.loginUrl}#/${paid ? 'plans' : 'account'}`;
  if (!site.signupUrl) return ACCESS_HASH;
  // "?next=plans": the account area opens the plans once the new account is made
  return paid ? site.signupUrl.replace('#', '?next=plans#') : site.signupUrl;
};
export const salesHref = () => site.salesUrl ?? signupHref('enterprise');
export const mailtoHref = (subject: string, body = '') =>
  `mailto:${site.contactEmail}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;

/** True for links that leave this page — they open in a new tab with safe rel attributes. */
export const isExternal = (href: string) => /^https?:\/\//.test(href);
export const externalProps = (href: string) =>
  isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {};
