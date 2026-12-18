"use client";

import { useEffect, useRef, useState } from "react";

// The word is typed correctly in the page, always, so search engines, screen readers and no-JS visitors get it
// and the layout is sized by the real word. A moment after load it falls into typos and corrects itself, like a
// mistake being caught; hovering it does it again. The typos are drawn on top of the hidden real word and take
// no space, so nothing around the headline can ever move while it plays.

const TYPOS = "mstkeasxz!?1@";

export function ScrambleWord({
  word,
  className = "",
  when = "load",
}: {
  word: string;
  className?: string;
  /** "load" runs a moment after the page opens; "view" waits until the word scrolls into sight. */
  when?: "load" | "view";
}): React.JSX.Element {
  const [shown, setShown] = useState<string | null>(null); // null: showing the real word
  const [caught, setCaught] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);
  const busy = useRef(false);

  function run(): void {
    if (busy.current || document.documentElement.dataset.motion === "off") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    busy.current = true;
    setCaught(false);
    const start = performance.now();
    const total = 1000;
    const tick = (): void => {
      const k = Math.min(1, (performance.now() - start) / total);
      const settled = Math.floor(k * k * word.length * 1.15);
      setShown(
        word
          .split("")
          .map((c, i) => (i < settled ? c : TYPOS[Math.floor(Math.random() * TYPOS.length)]))
          .join(""),
      );
      if (k < 1) timer.current = requestAnimationFrame(tick);
      else {
        setShown(null);
        setCaught(true);
        busy.current = false;
      }
    };
    timer.current = requestAnimationFrame(tick);
  }

  useEffect(() => {
    let first = 0;
    let io: IntersectionObserver | undefined;
    if (when === "view" && box.current) {
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          io?.disconnect();
          first = window.setTimeout(run, 250);
        },
        { threshold: 0.6 },
      );
      io.observe(box.current);
    } else {
      first = window.setTimeout(run, 1100);
    }
    return () => {
      clearTimeout(first);
      io?.disconnect();
      cancelAnimationFrame(timer.current);
    };
    // run only reads refs and the constant word
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [when]);

  return (
    <span
      ref={box}
      className={`scribble relative inline-block ${className}`}
      data-caught={caught}
      onPointerEnter={run}
    >
      <span className={shown === null ? "" : "invisible"}>{word}</span>
      {shown !== null && (
        <span aria-hidden="true" className="absolute top-0 left-0 whitespace-nowrap">
          {shown}
        </span>
      )}
    </span>
  );
}
