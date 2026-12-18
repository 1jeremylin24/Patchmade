"use client";

import { useEffect, useRef } from "react";

// A quilt of tiles behind the hero. Tiles swell near the pointer. Now and then one turns yellow like a caught
// mistake, then gets patched: it turns green with a stitched edge and a check. A click sends a patching ripple.
// Decorative only (aria-hidden). It stops when off screen, in a hidden tab, when the visitor pauses motion,
// and under reduced motion it draws one still frame.

const CELL = 46;
const GAP = 5;
const MISTAKE_MS = 850;
const PATCHED_MS = 1700;
const RIPPLE_SPEED = 0.7; // px per ms
const REACH = 150; // px around the pointer

type Tile = { heat: number; phase: 0 | 1 | 2; since: number; tone: number };

function token(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/** "#rrggbb" to "r,g,b" so alpha can vary per tile. */
function rgb(hex: string): string {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
}

export function PatchField({ calm = false, className = "" }: { calm?: boolean; className?: string }): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const host = canvas.parentElement as HTMLElement;
    const accent = rgb(token("--color-accent", "#ff5c1c"));
    const mark = rgb(token("--color-mark", "#ffe066"));
    const patched = rgb(token("--color-patched", "#34d27b"));
    const ink = token("--color-ink", "#171a24");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");

    let cols = 0;
    let rows = 0;
    let w = 0;
    let h = 0;
    let tiles: Tile[] = [];
    let pointer: { x: number; y: number } | null = null;
    const ripples: { x: number; y: number; t0: number }[] = [];
    let raf = 0;
    let last = 0;
    let nextMistake = 0;
    let visible = true;

    const paused = (): boolean => document.documentElement.dataset.motion === "off";

    function layout(): void {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const rect = host.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL) + 1;
      rows = Math.ceil(h / CELL) + 1;
      // A fixed tone per tile (a cheap hash), so the quilt looks hand-pieced rather than a flat grid.
      tiles = Array.from({ length: cols * rows }, (_, i): Tile => ({
        heat: 0,
        phase: 0,
        since: 0,
        tone: Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1),
      }));
    }

    function tile(x: number, y: number, s: number, r: number): void {
      ctx!.beginPath();
      if (typeof ctx!.roundRect === "function") ctx!.roundRect(x, y, s, s, r);
      else ctx!.rect(x, y, s, s);
    }

    function draw(now: number): void {
      ctx!.clearRect(0, 0, w, h);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const t = tiles[j * cols + i];
          if (!t) continue;
          const cx = i * CELL + CELL / 2;
          const cy = j * CELL + CELL / 2;
          const size = CELL - GAP;
          const swell = 1 + t.heat * 0.3;
          const s = size * swell;
          const x = cx - s / 2;
          const y = cy - s / 2;

          // Resting tint, then more light near the pointer. Kept dim so the headline always reads.
          const a = 0.045 + t.tone * 0.05 + t.heat * 0.34;
          ctx!.fillStyle = `rgba(${accent},${a})`;
          tile(x, y, s, 8);
          ctx!.fill();

          if (t.phase === 1) {
            const k = Math.max(0, 1 - (now - t.since) / MISTAKE_MS);
            ctx!.fillStyle = `rgba(${mark},${0.2 + k * 0.6})`;
            tile(x, y, s, 8);
            ctx!.fill();
            // A small cross, the mark of a mistake.
            ctx!.strokeStyle = ink;
            ctx!.lineWidth = 2.4;
            ctx!.lineCap = "round";
            const c = s * 0.16;
            ctx!.beginPath();
            ctx!.moveTo(cx - c, cy - c);
            ctx!.lineTo(cx + c, cy + c);
            ctx!.moveTo(cx + c, cy - c);
            ctx!.lineTo(cx - c, cy + c);
            ctx!.stroke();
          } else if (t.phase === 2) {
            const k = Math.max(0, 1 - (now - t.since) / PATCHED_MS);
            ctx!.fillStyle = `rgba(${patched},${0.07 + k * 0.22})`;
            tile(x, y, s, 8);
            ctx!.fill();
            // Stitched edge, like a patch sewn on.
            ctx!.setLineDash([4, 4]);
            ctx!.strokeStyle = `rgba(${patched},${0.25 + k * 0.45})`;
            ctx!.lineWidth = 1.5;
            tile(x + 3, y + 3, s - 6, 6);
            ctx!.stroke();
            ctx!.setLineDash([]);
            // The check draws itself.
            const progress = Math.min(1, (now - t.since) / 260);
            ctx!.strokeStyle = `rgba(${patched},${0.4 + k * 0.5})`;
            ctx!.lineWidth = 2.6;
            ctx!.lineCap = "round";
            ctx!.lineJoin = "round";
            const p1 = { x: cx - s * 0.16, y: cy + s * 0.02 };
            const p2 = { x: cx - s * 0.04, y: cy + s * 0.14 };
            const p3 = { x: cx + s * 0.18, y: cy - s * 0.12 };
            ctx!.beginPath();
            ctx!.moveTo(p1.x, p1.y);
            const first = Math.min(1, progress * 2);
            ctx!.lineTo(p1.x + (p2.x - p1.x) * first, p1.y + (p2.y - p1.y) * first);
            if (progress > 0.5) {
              const second = (progress - 0.5) * 2;
              ctx!.lineTo(p2.x + (p3.x - p2.x) * second, p2.y + (p3.y - p2.y) * second);
            }
            ctx!.stroke();
          }
        }
      }
    }

    function step(now: number): void {
      const dt = Math.min(48, now - last);
      last = now;
      // Heat follows the pointer smoothly instead of snapping to it.
      const follow = Math.min(1, dt * 0.012);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const t = tiles[j * cols + i];
          if (!t) continue;
          const cx = i * CELL + CELL / 2;
          const cy = j * CELL + CELL / 2;
          let target = 0;
          if (pointer) {
            const dist = Math.hypot(cx - pointer.x, cy - pointer.y);
            target = Math.max(0, 1 - dist / REACH) ** 2;
          }
          t.heat += (target - t.heat) * follow;
          if (t.phase === 1 && now - t.since > MISTAKE_MS) {
            t.phase = 2;
            t.since = now;
          } else if (t.phase === 2 && now - t.since > PATCHED_MS) {
            t.phase = 0;
          }
          for (const r of ripples) {
            const reach = (now - r.t0) * RIPPLE_SPEED;
            if (Math.abs(Math.hypot(cx - r.x, cy - r.y) - reach) < 26 && t.phase === 0) {
              t.phase = 2;
              t.since = now;
            }
          }
        }
      }
      while (ripples[0] && now - ripples[0].t0 > 1400) ripples.shift();

      // Now and then a tile "makes a mistake".
      if (now > nextMistake) {
        nextMistake = now + (calm ? 2200 : 700 + Math.random() * 800);
        const t = tiles[Math.floor(Math.random() * tiles.length)];
        if (t && t.phase === 0) {
          t.phase = 1;
          t.since = now;
        }
      }
      draw(now);
    }

    function frame(now: number): void {
      raf = 0;
      if (!visible || document.hidden || paused()) return;
      step(now);
      raf = requestAnimationFrame(frame);
    }

    function start(): void {
      if (raf || reduce.matches || paused() || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    /** One still frame: a few tiles caught and patched, so the picture still tells the story. */
    function still(): void {
      layout();
      const now = performance.now();
      [7, 23, 41, 58, 76, 90].forEach((n, k) => {
        const t = tiles[(n * 3) % Math.max(1, tiles.length)];
        if (t) {
          t.phase = k % 2 ? 1 : 2;
          t.since = now - (t.phase === 1 ? 0 : 400);
        }
      });
      draw(now);
    }

    function setup(): void {
      cancelAnimationFrame(raf);
      raf = 0;
      if (reduce.matches) still();
      else {
        layout();
        draw(performance.now());
        start();
      }
    }

    function onMove(e: PointerEvent): void {
      if (reduce.matches) return;
      const r = canvas!.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      pointer = x >= 0 && y >= 0 && x <= r.width && y <= r.height ? { x, y } : null;
      if (pointer) start();
    }
    function onDown(e: PointerEvent): void {
      if (reduce.matches || paused()) return;
      const r = canvas!.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      ripples.push({ x, y, t0: performance.now() });
      start();
    }
    const onLeave = (): void => {
      pointer = null;
    };
    const onToggle = (): void => {
      if (paused()) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else start();
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) start();
    });
    io.observe(host);
    const ro = new ResizeObserver(() => setup());
    ro.observe(host);

    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", start);
    addEventListener("motionchange", onToggle);
    reduce.addEventListener("change", setup);
    setup();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", start);
      removeEventListener("motionchange", onToggle);
      reduce.removeEventListener("change", setup);
    };
  }, [calm]);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full ${className}`} />;
}
