import { Fragment, createElement, type ElementType } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/** `breakBefore` starts the segment on a new line from the sm breakpoint up (mobile wraps naturally). */
type Segment = { text: string; className?: string; breakBefore?: boolean };

type BlurTextProps = {
  /** Plain text, or segments when part of the line needs its own style (e.g. gradient). */
  text: string | Segment[];
  as?: ElementType;
  className?: string;
  /** Seconds between words. */
  stagger?: number;
  delay?: number;
  /** Animate on mount (hero) instead of when scrolled into view. */
  immediate?: boolean;
};

/**
 * Word-by-word blur-in reveal. Screen readers get the full sentence once via aria-label;
 * the animated word spans are hidden from them.
 */
export function BlurText({ text, as = 'span', className, stagger = 0.06, delay = 0, immediate = false }: BlurTextProps) {
  const reduce = useReducedMotion();
  const segments: Segment[] = typeof text === 'string' ? [{ text }] : text;
  const full = segments.map((s) => s.text).join('');

  let index = 0;
  const words = segments.flatMap((seg) =>
    seg.text
      .split(/(\s+)/)
      .filter(Boolean)
      .map((w, j) => ({ w, cls: seg.className, br: j === 0 && seg.breakBefore, space: /^\s+$/.test(w), i: /^\s+$/.test(w) ? -1 : index++ }))
  );

  const to = { opacity: 1, filter: 'blur(0px)', y: 0 };
  const from = reduce ? to : { opacity: 0, filter: 'blur(12px)', y: 18 };

  return createElement(
    as,
    { className },
    <span className="sr-only">{full}</span>,
    words.map((t, k) =>
      t.space ? (
        <span key={k} aria-hidden> </span>
      ) : (
        <Fragment key={k}>
        {t.br && <br aria-hidden className="hidden sm:inline" />}
        <motion.span
          key={k}
          aria-hidden
          className={`inline-block will-change-[filter,transform] ${t.cls ?? ''}`}
          initial={from}
          {...(immediate ? { animate: to } : { whileInView: to, viewport: { once: true, margin: '-60px' } })}
          transition={{ duration: 0.7, delay: delay + t.i * stagger, ease: [0.21, 0.6, 0.35, 1] }}
        >
          {t.w}
        </motion.span>
        </Fragment>
      )
    )
  );
}
