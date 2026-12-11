import { useEffect, useRef } from "react";

/**
 * A short burst of Instay red and white confetti, drawn on a canvas over the page.
 * Plays once per `id` (stored in localStorage, so a reload or React's double effects don't
 * replay it), skips entirely for people who turn off motion, and uses fewer pieces on phones.
 */
const colors = ["#d20e42", "#b10936", "#ff385c", "#f9a8b8", "#ffffff"];
const seenKey = (id: string) => `instay:confetti:${id}`;

export function Confetti({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (localStorage.getItem(seenKey(id))) return;
    } catch {
      // Storage blocked: still play, it just may replay on reload.
    }
    // Marked as seen once it has really started, so React's double effect in development
    // (run, clean up, run again) still plays it once.
    const mark = window.setTimeout(() => {
      try {
        localStorage.setItem(seenKey(id), "1");
      } catch {
        // ignore
      }
    }, 250);
    const ctx = canvas.getContext("2d");
    if (!ctx) return () => window.clearTimeout(mark);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const count = w < 640 ? 70 : 120;
    const pieces = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: -20 - Math.random() * h * 0.4,
      vx: (Math.random() - 0.5) * 2.4,
      vy: 2 + Math.random() * 3,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)] ?? "#d20e42",
    }));

    const start = performance.now();
    const duration = 3200;
    let frame = 0;
    const draw = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = t > duration - 600 ? Math.max(0, (duration - t) / 600) : 1;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05;
        p.rot += p.spin;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        if (p.color === "#ffffff") {
          ctx.strokeStyle = "#f9a8b8";
          ctx.lineWidth = 1;
          ctx.strokeRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        }
        ctx.restore();
      }
      if (t < duration) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, w, h);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      window.clearTimeout(mark);
      cancelAnimationFrame(frame);
    };
  }, [id]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 size-full"
    />
  );
}
