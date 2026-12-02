import { useEffect, useState, type RefObject } from 'react';

/** Tracks the `dark` class on <html> so canvas/WebGL effects can re-tint on theme change. */
export function useIsDark() {
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );
  useEffect(() => {
    const root = document.documentElement;
    const mo = new MutationObserver(() => setDark(root.classList.contains('dark')));
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

function useMedia(query: string, fallback = false) {
  const [match, setMatch] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : fallback
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

export const useReducedMotionPref = () => useMedia('(prefers-reduced-motion: reduce)');
/** True on mouse/trackpad devices — pointer-driven effects are skipped on touch. */
export const useFinePointer = () => useMedia('(hover: hover) and (pointer: fine)');

/** True while the element is on screen — used to pause render loops offscreen. */
export function useInView<T extends Element>(ref: RefObject<T | null>, rootMargin = '100px') {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}
