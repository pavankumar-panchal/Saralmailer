import { useRef, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useFinePointer } from '@/hooks/useFx';

type MagnetProps = {
  children: ReactNode;
  /** Higher = weaker pull. */
  strength?: number;
  /** Extra px around the element where the pull starts. */
  padding?: number;
  className?: string;
};

/** Pulls its child toward the cursor when nearby, springs back on leave. */
export function Magnet({ children, strength = 4, padding = 40, className = '' }: MagnetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 16, mass: 0.4 });

  if (!fine || reduce) return <div className={`inline-block ${className}`}>{children}</div>;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = ref.current!.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) / strength);
    y.set((e.clientY - (r.top + r.height / 2)) / strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{ padding, margin: -padding }}
      className={`inline-block ${className}`}
    >
      <motion.div style={{ x, y }}>
        {children}
      </motion.div>
    </div>
  );
}
