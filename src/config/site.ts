/**
 * Site-wide links and contact details — the ONE place to edit before launch.
 *
 * Any value left as `null` is treated as "not available yet":
 *   • footer links and social icons with `null` are hidden (no dead links)
 *   • the Login button is hidden while `loginUrl` is null
 *   • sign-up CTAs fall back to the on-page live demo (`#demo`)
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

export const site: SiteConfig = {
  name: 'SaralMailer',
  url: 'https://pavankumar-panchal.github.io/Saralmailer/',
  verifyApiUrl: import.meta.env.VITE_VERIFY_API_URL || null,
  signupUrl: null,
  loginUrl: null,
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

/** Section the sign-up CTAs scroll to until a real sign-up URL is configured. */
export const DEMO_ANCHOR = '#demo';

export const signupHref = () => site.signupUrl ?? DEMO_ANCHOR;
export const salesHref = () => site.salesUrl ?? signupHref();

/** True for links that leave this page — they open in a new tab with safe rel attributes. */
export const isExternal = (href: string) => /^https?:\/\//.test(href);
export const externalProps = (href: string) =>
  isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {};
