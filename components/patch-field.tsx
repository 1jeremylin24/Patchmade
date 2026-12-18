"use client";

import { useEffect, useRef } from "react";

// A quilt of tiles behind the hero. Tiles swell near the pointer. Now and then one turns yellow like a caught
// mistake, then gets patched: it turns green with a stitched edge and a check. A click sends a patching ripple.
//
// Cheap on purpose: it only runs frames while something is actually changing (a moving pointer, a tile being
// patched, a ripple). When the scene is still it stops completely and a timer wakes it for the next mistake.
// Resting tiles are drawn in a few batched passes, tiles are bigger on phones, and it caps itself at 30fps when
// it measures that the device is struggling. Decorative only (aria-hidden). It also stops when off screen, in a
// hidden tab, when the visitor pauses motion, and under reduced motion it draws one still frame.

const GAP = 5;
const BUCKETS = 5;
const MISTAKE_MS = 750;
const PATCHED_MS = 1300;
const RIPPLE_SPEED = 0.7; // px per ms
const REACH = 150; // px around the pointer

type Tile = { heat: number; target: number; phase: 0 | 1 | 2; since: number; bucket: number };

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

    let cell = 46;
    let cols = 0;
    let rows = 0;
    let w = 0;
    let h = 0;
    let tiles: Tile[] = [];
    let resting: HTMLCanvasElement | null = null; // the whole quilt at rest, painted once per size
    let pointer: { x: number; y: number } | null = null;
    const ripples: { x: number; y: number; t0: number }[] = [];
    let raf = 0;
    let timer = 0;
    let last = 0;
    let lastDraw = 0;
    let slowAvg = 16; // moving average of the time between frames, in ms
    let frameGap = 0; // 0 = every frame; 33 = cap at about 30fps once the device proves slow
    let visible = true;

    const paused = (): boolean => document.documentElement.dataset.motion === "off";
    const canRun = (): boolean => visible && !document.hidden && !paused() && !reduce.matches;

    function layout(): void {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      const rect = host.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = w < 640 ? 60 : 46; // fewer, larger tiles on phones
      cols = Math.ceil(w / cell) + 1;
      rows = Math.ceil(h / cell) + 1;
      // A fixed tone per tile (a cheap hash), so the quilt looks hand-pieced rather than a flat grid.
      tiles = Array.from({ length: cols * rows }, (_, i): Tile => {
        const tone = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
        return { heat: 0, target: 0, phase: 0, since: 0, bucket: Math.min(BUCKETS - 1, Math.floor(tone * BUCKETS)) };
      });
      paintResting(dpr);
    }

    /** Paints every tile at rest into an off-screen image, so a frame is one copy plus the few tiles in motion. */
    function paintResting(dpr: number): void {
      resting = null;
      if (canvas!.width === 0 || canvas!.height === 0) return; // the container is collapsed (a page is changing)
      resting = document.createElement("canvas");
      resting.width = canvas!.width;
      resting.height = canvas!.height;
      const c = resting.getContext("2d");
      if (!c) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = cell - GAP;
      for (let b = 0; b < BUCKETS; b++) {
        c.beginPath();
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            if (tiles[j * cols + i]?.bucket !== b) continue;
            if (typeof c.roundRect === "function") c.roundRect(i * cell + GAP / 2, j * cell + GAP / 2, size, size, 8);
            else c.rect(i * cell + GAP / 2, j * cell + GAP / 2, size, size);
          }
        }
        c.fillStyle = `rgba(${accent},${0.045 + (b / (BUCKETS - 1)) * 0.05})`;
        c.fill();
      }
    }

    function rect(x: number, y: number, s: number, r: number): void {
      if (typeof ctx!.roundRect === "function") ctx!.roundRect(x, y, s, s, r);
      else ctx!.rect(x, y, s, s);
    }

    function draw(now: number): void {
      if (w <= 0 || h <= 0) return;
      ctx!.clearRect(0, 0, w, h);
      const size = cell - GAP;

      // The quilt at rest is one image copy; only tiles in motion are drawn on top.
      if (resting && resting.width > 0 && resting.height > 0) ctx!.drawImage(resting, 0, 0, w, h);

      // Tiles that are doing something: drawn one by one.
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const t = tiles[j * cols + i];
          if (!t || (t.heat <= 0.02 && t.phase === 0)) continue;
          const cx = i * cell + cell / 2;
          const cy = j * cell + cell / 2;
          const s = size * (1 + t.heat * 0.3);
          const x = cx - s / 2;
          const y = cy - s / 2;

          // More light near the pointer. Kept dim so the headline always reads.
          ctx!.fillStyle = `rgba(${accent},${t.heat * 0.34})`;
          ctx!.beginPath();
          rect(x, y, s, 8);
          ctx!.fill();

          if (t.phase === 1) {
            const k = Math.max(0, 1 - (now - t.since) / MISTAKE_MS);
            ctx!.fillStyle = `rgba(${mark},${0.2 + k * 0.6})`;
            ctx!.beginPath();
            rect(x, y, s, 8);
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
            ctx!.beginPath();
            rect(x, y, s, 8);
            ctx!.fill();
            // Stitched edge, like a patch sewn on.
            ctx!.setLineDash([4, 4]);
            ctx!.strokeStyle = `rgba(${patched},${0.25 + k * 0.45})`;
            ctx!.lineWidth = 1.5;
            ctx!.beginPath();
            rect(x + 3, y + 3, s - 6, 6);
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

    /** Moves everything one step. Returns true while anything is still changing. */
    function update(now: number, dt: number): boolean {
      const follow = Math.min(1, dt * 0.012);
      let active = ripples.length > 0;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const t = tiles[j * cols + i];
          if (!t) continue;
          const cx = i * cell + cell / 2;
          const cy = j * cell + cell / 2;
          t.target = pointer ? Math.max(0, 1 - Math.hypot(cx - pointer.x, cy - pointer.y) / REACH) ** 2 : 0;
          t.heat += (t.target - t.heat) * follow;
          if (Math.abs(t.target - t.heat) > 0.004) active = true;
          if (t.phase === 1 && now - t.since > MISTAKE_MS) {
            t.phase = 2;
            t.since = now;
          } else if (t.phase === 2 && now - t.since > PATCHED_MS) {
            t.phase = 0;
          }
          if (t.phase !== 0) active = true;
          for (const r of ripples) {
            const reach = (now - r.t0) * RIPPLE_SPEED;
            if (Math.abs(Math.hypot(cx - r.x, cy - r.y) - reach) < 26 && t.phase === 0) {
              t.phase = 2;
              t.since = now;
              active = true;
            }
          }
        }
      }
      while (ripples[0] && now - ripples[0].t0 > 1400) ripples.shift();
      return active;
    }

    function frame(now: number): void {
      raf = 0;
      if (!canRun()) return;
      const gapNow = pointer ? frameGap : Math.max(frameGap, 40); // about 25fps by itself; full rate only while the pointer is moving
      if (now - lastDraw < gapNow - 1) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const gap = now - last;
      last = now;
      slowAvg = slowAvg * 0.92 + gap * 0.08;
      if (frameGap === 0 && slowAvg > 26) frameGap = 30; // struggling: settle for about 30fps
      const active = update(now, Math.min(48, gap));
      draw(now);
      lastDraw = now;
      if (active) raf = requestAnimationFrame(frame);
      else scheduleMistake(); // quiet again: nothing runs until the next mistake
    }

    function kick(): void {
      if (raf || !canRun()) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function scheduleMistake(): void {
      if (timer || !canRun()) return;
      timer = window.setTimeout(
        () => {
          timer = 0;
          if (!canRun()) return;
          const t = tiles[Math.floor(Math.random() * tiles.length)];
          if (t && t.phase === 0) {
            t.phase = 1;
            t.since = performance.now();
          }
          kick();
        },
        calm ? 2600 : 1400 + Math.random() * 1200,
      );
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
      clearTimeout(timer);
      raf = 0;
      timer = 0;
      if (reduce.matches) {
        still();
        return;
      }
      layout();
      draw(performance.now());
      scheduleMistake();
    }

    function onMove(e: PointerEvent): void {
      if (reduce.matches) return;
      const r = canvas!.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      pointer = x >= 0 && y >= 0 && x <= r.width && y <= r.height ? { x, y } : null;
      if (pointer) kick();
    }
    function onDown(e: PointerEvent): void {
      if (reduce.matches || paused()) return;
      const r = canvas!.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      ripples.push({ x, y, t0: performance.now() });
      kick();
    }
    const onLeave = (): void => {
      pointer = null;
      kick();
    };
    const wake = (): void => {
      kick();
      scheduleMistake();
    };
    const onToggle = (): void => {
      if (paused()) {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        raf = 0;
        timer = 0;
      } else wake();
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) wake();
    });
    io.observe(host);
    const ro = new ResizeObserver(() => setup());
    ro.observe(host);

    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", wake);
    addEventListener("motionchange", onToggle);
    reduce.addEventListener("change", setup);
    setup();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      io.disconnect();
      ro.disconnect();
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", wake);
      removeEventListener("motionchange", onToggle);
      reduce.removeEventListener("change", setup);
    };
  }, [calm]);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full ${className}`} />;
}
