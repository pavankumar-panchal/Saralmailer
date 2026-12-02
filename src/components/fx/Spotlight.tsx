import { useRef, type PointerEvent, type ReactNode } from 'react';

/**
 * Grid-level spotlight: one pointer listener on the container updates every card's
 * --mx/--my, so neighbouring cards' borders light up as the cursor approaches them.
 * Styling lives in index.css (.spotlight-*).
 */
export function SpotlightGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const cards = ref.current?.querySelectorAll<HTMLElement>('[data-spotlight]');
    cards?.forEach((card) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  };

  return (
    <div ref={ref} onPointerMove={onMove} className={`spotlight-grid ${className}`}>
      {children}
    </div>
  );
}

export function SpotlightCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div data-spotlight className={`spotlight-card ${className}`}>
      <span aria-hidden className="spotlight-fill" />
      <span aria-hidden className="spotlight-border" />
      <div className="relative z-[1] h-full">{children}</div>
    </div>
  );
}
