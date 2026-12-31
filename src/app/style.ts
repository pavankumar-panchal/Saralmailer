import type { EmblemKind } from '@/components/svg/Art';

export const bigButton =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-6 py-3 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-50';

export const emblemKind = (status: string, result?: string | null): EmblemKind =>
  status === 'valid' || status === 'risky' || status === 'do_not_mail' || status === 'invalid' || status === 'unknown'
    ? status
    : status === 'catch_all'
      ? 'risky'
      : result === 'valid'
        ? 'valid'
        : 'unknown';
