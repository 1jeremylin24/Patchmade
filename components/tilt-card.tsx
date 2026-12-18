"use client";

import { useRef } from "react";

// Tips toward the pointer in 3D, with a soft light that follows it. Mouse only: touch and pen leave it flat,
// and reduced motion turns it off in CSS (.tilt in globals.css).
export function TiltCard({ children }: { children: React.ReactNode }): React.JSX.Element {
  const inner = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  function move(e: React.PointerEvent<HTMLDivElement>): void {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = inner.current;
      if (!el) return;
      el.dataset.live = "true";
      el.style.setProperty("--rx", `${((0.5 - py) * 5).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((px - 0.5) * 7).toFixed(2)}deg`);
      el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
    });
  }

  function leave(): void {
    cancelAnimationFrame(frame.current);
    const el = inner.current;
    if (!el) return;
    el.dataset.live = "false";
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }

  return (
    <div className="tilt-stage" onPointerMove={move} onPointerLeave={leave}>
      <div ref={inner} className="tilt" data-live="false">
        {children}
        <span aria-hidden="true" className="tilt-glare" />
      </div>
    </div>
  );
}
