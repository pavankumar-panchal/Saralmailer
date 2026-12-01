import { Moon, Sun } from 'lucide-react';

type ThemeToggleProps = {
  dark: boolean;
  onToggle: () => void;
};

export function ThemeToggle({ dark, onToggle }: ThemeToggleProps) {
  return (
    <button
      onClick={onToggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200 dark:border-ink-700 bg-white/70 dark:bg-ink-900/70 text-ink-600 dark:text-ink-300 hover:text-brand-600 dark:hover:text-brand-400 hover:border-brand-300 transition-colors"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
