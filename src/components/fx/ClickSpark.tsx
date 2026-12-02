import { useEffect, useRef } from 'react';
import { useIsDark, useReducedMotionPref } from '@/hooks/useFx';

type Spark = { x: number; y: number; angle: number; t0: number };

/**
 * Page-wide click sparks on a single fixed canvas. The render loop only runs
 * while sparks are alive, so it costs nothing when idle.
 */
export function ClickSpark({ count = 9, radius = 22, duration = 420 }: { count?: number; radius?: number; duration?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dark = useIsDark();
  const reduced = useReducedMotionPref();
  const colorRef = useRef('');
  colorRef.current = dark ? '#8ec7ff' : '#1a68f5';

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let sparks: Spark[] = [];
    let raf = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      sparks = sparks.filter((s) => now - s.t0 < duration);
      ctx.strokeStyle = colorRef.current;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const s of sparks) {
        const p = (now - s.t0) / duration;
        const e = p * (2 - p); // ease-out
        const dist = e * radius;
        const len = 9 * (1 - e);
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.moveTo(s.x + dist * Math.cos(s.angle), s.y + dist * Math.sin(s.angle));
        ctx.lineTo(s.x + (dist + len) * Math.cos(s.angle), s.y + (dist + len) * Math.sin(s.angle));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      raf = sparks.length ? requestAnimationFrame(draw) : 0;
    };

    const onClick = (e: MouseEvent) => {
      const now = performance.now();
      for (let i = 0; i < count; i++) {
        sparks.push({ x: e.clientX, y: e.clientY, angle: (2 * Math.PI * i) / count, t0: now });
      }
      if (!raf) raf = requestAnimationFrame(draw);
    };
    window.addEventListener('click', onClick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
    };
  }, [reduced, count, radius, duration]);

  if (reduced) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-[100] h-full w-full" />;
}
