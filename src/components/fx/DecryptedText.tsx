import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotionPref } from '@/hooks/useFx';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*<>/{}';

type DecryptedTextProps = {
  text: string;
  className?: string;
  /** ms per revealed character */
  speed?: number;
};

/** Scrambles characters and resolves them left-to-right the first time it scrolls into view. */
export function DecryptedText({ text, className, speed = 38 }: DecryptedTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, '0px');
  const reduced = useReducedMotionPref();
  const [out, setOut] = useState(text);
  const done = useRef(false);

  useEffect(() => {
    if (!inView || done.current || reduced) return;
    done.current = true;
    let revealed = 0;
    let frame = 0;
    const id = window.setInterval(() => {
      frame++;
      if (frame % 2 === 0) revealed++;
      setOut(
        text
          .split('')
          .map((ch, i) => (i < revealed || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join('')
      );
      if (revealed >= text.length) window.clearInterval(id);
    }, speed / 2);
    return () => {
      window.clearInterval(id);
      setOut(text); // never leave it half-scrambled if interrupted
    };
  }, [inView, reduced, text, speed]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{out}</span>
    </span>
  );
}
