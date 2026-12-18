"use client";

import { useEffect, useRef, useState } from "react";
import { buttonStyles } from "@/components/button";
import { Icon } from "@/components/icons";

const WAIT = 300; // seconds, as in the app
type Step = "ready" | "waiting" | "undone" | "gone";

const HEADLINE: Record<Exclude<Step, "waiting">, string> = {
  ready: "Press Send",
  undone: "Taken back",
  gone: "It's gone",
};
const DETAIL: Record<Step, string> = {
  ready: "Go on. It's only practice, and nothing leaves this page.",
  waiting: "Nobody has it yet. Just noticed the date is wrong?",
  undone: "Nobody got it, and nobody knows. Fix the date and send it again.",
  gone: "All 7 people have it now. That's what most email feels like the moment you press Send.",
};

/** The wait before a send, to play with. It copies how the app behaves and sends nothing. */
export function TryUndo() {
  const [step, setStep] = useState<Step>("ready");
  const [left, setLeft] = useState(WAIT);
  const main = useRef<HTMLButtonElement>(null);
  const endsAt = useRef(0);

  useEffect(() => {
    if (step !== "waiting") return;
    // Measured from the clock, because browsers slow timers down in background tabs.
    const tick = (): void => {
      const seconds = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) setStep("gone");
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [step]);

  function go(next: Step): void {
    if (next === "waiting") {
      endsAt.current = Date.now() + WAIT * 1000;
      setLeft(WAIT);
    }
    setStep(next);
    main.current?.focus({ preventScroll: true }); // "Skip the wait" disappears when it's pressed
  }

  const waiting = step === "waiting";
  return (
    <div className="overflow-hidden rounded-xl bg-white text-ink">
      <div className="p-6 sm:p-8">
        <p className="text-muted">Spring planting day, to Garden members</p>
        {waiting ? (
          <p role="timer" className="mt-2 font-display text-[clamp(3.5rem,9vw,6rem)] leading-none font-bold tracking-tight tabular-nums">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </p>
        ) : (
          <p key={step} className="swap-in mt-2 font-display text-[clamp(2.75rem,7vw,4.5rem)] leading-[1.33] font-bold tracking-tight">
            {HEADLINE[step]}
          </p>
        )}
        <p aria-live="polite" className="mt-3 min-h-14 max-w-md text-lg leading-snug">
          {DETAIL[step]}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <button ref={main} type="button" onClick={() => go(waiting ? "undone" : "waiting")} className={buttonStyles.primary}>
            <Icon name={waiting ? "undo" : "send"} />
            {waiting && "Undo"}
            {step === "ready" && "Send to 7 people"}
            {(step === "undone" || step === "gone") && "Send it again"}
          </button>
          {waiting && (
            <button type="button" onClick={() => go("gone")} className={buttonStyles.secondary}>
              Skip the wait
            </button>
          )}
        </div>
      </div>
      {/* How much of the five minutes is left. */}
      <div aria-hidden="true" className="h-2 bg-line">
        <div
          className="h-full origin-left bg-accent transition-transform duration-300 ease-linear"
          style={{ transform: `scaleX(${waiting ? left / WAIT : step === "gone" ? 0 : 1})` }}
        />
      </div>
    </div>
  );
}
