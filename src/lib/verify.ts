/** Event other sections dispatch to run an address through the on-page pipeline demo. */
export const VERIFY_EVENT = 'saralmailer:verify';

/** Scroll to the live demo and run `email` through it. */
export function requestVerify(email: string) {
  document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  // let the scroll start so the visitor sees the run begin
  window.setTimeout(() => window.dispatchEvent(new CustomEvent(VERIFY_EVENT, { detail: email })), 350);
}
