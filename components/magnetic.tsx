"use client";

import { useRef } from "react";

// The wrapped button leans a few pixels toward a nearby mouse, then settles back. Mouse only.
export function Magnetic({ children }: { children: React.ReactNode }): React.JSX.Element {
  const inner = useRef<HTMLSpanElement>(null);

  function move(e: React.PointerEvent<HTMLSpanElement>): void {
    if (e.pointerType !== "mouse" || !inner.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    inner.current.style.transform = `translate(${Math.max(-9, Math.min(9, dx * 0.18))}px, ${Math.max(-7, Math.min(7, dy * 0.22))}px)`;
  }
  function leave(): void {
    if (inner.current) inner.current.style.transform = "";
  }

  // The padding is a catch zone so the pull starts just before the pointer reaches the button.
  return (
    <span className="magnet -m-4 inline-block p-4" onPointerMove={move} onPointerLeave={leave}>
      <span ref={inner} className="magnet-inner inline-block">
        {children}
      </span>
    </span>
  );
}
