import { useEffect, useRef } from 'react';
import { useInView, useReducedMotionPref } from '@/hooks/useFx';

type DotGridProps = {
  gap?: number;
  dotSize?: number;
  /** Cursor influence radius in px. */
  reach?: number;
  baseColor?: string;
  activeColor?: [number, number, number];
  className?: string;
};

/**
 * Canvas dot field that bulges away from the cursor and glows near it.
 * Listens on window so it reacts even though it sits behind content (pointer-events: none).
 */
export function DotGrid({
  gap = 26,
  dotSize = 1.6,
  reach = 160,
  baseColor = 'rgba(148,163,184,0.22)',
  activeColor = [139, 92, 246],
  className = '',
}: DotGridProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(wrapRef);
  const reduced = useReducedMotionPref();

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || !inView) return;
    const ctx = canvas.getContext('2d')!;
    let w = 0;
    let h = 0;
    let dots: { x: number; y: number; ox: number; oy: number }[] = [];
    const mouse = { x: -9999, y: -9999 };

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      const ox = (w % gap) / 2;
      const oy = (h % gap) / 2;
      for (let y = oy; y < h; y += gap) for (let x = ox; x < w; x += gap) dots.push({ x, y, ox: x, oy: y });
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(wrap);

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -9999;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    let raf = 0;
    const [ar, ag, ab] = activeColor;
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        const dx = d.ox - mouse.x;
        const dy = d.oy - mouse.y;
        const dist = Math.hypot(dx, dy);
        const f = Math.max(0, 1 - dist / reach);
        // push away from the cursor, ease back home
        const tx = d.ox + (dist ? (dx / dist) * f * 14 : 0);
        const ty = d.oy + (dist ? (dy / dist) * f * 14 : 0);
        d.x += (tx - d.x) * 0.15;
        d.y += (ty - d.y) * 0.15;
        ctx.beginPath();
        ctx.arc(d.x, d.y, dotSize + f * 1.4, 0, Math.PI * 2);
        ctx.fillStyle = f > 0.02 ? `rgba(${ar},${ag},${ab},${0.25 + f * 0.75})` : baseColor;
        ctx.fill();
      }
      if (!reduced && !document.hidden) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduced) raf = requestAnimationFrame(frame);
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduced, gap, dotSize, reach, baseColor, activeColor.join()]);

  return (
    <div ref={wrapRef} aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
