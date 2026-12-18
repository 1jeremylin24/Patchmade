"use client";

import { useEffect, useRef } from "react";

// A soft orange light that follows the pointer across the section it sits in. Put it inside a "relative" section.
export function GlowLayer(): React.JSX.Element {
  const layer = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = layer.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    let frame = 0;
    const move = (e: PointerEvent): void => {
      if (e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
        el.dataset.on = "true";
      });
    };
    const out = (): void => {
      el.dataset.on = "false";
    };
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", out);
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", out);
    };
  }, []);

  return <span ref={layer} aria-hidden="true" className="glow-layer" data-on="false" />;
}
