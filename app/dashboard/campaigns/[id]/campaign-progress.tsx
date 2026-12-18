"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { buttonStyles } from "@/components/button";
import { Icon } from "@/components/icons";
import type { Result } from "@/lib/result";
import { skipWait, stopCampaign } from "../actions";

type Props = { id: string; status: "scheduled" | "sending"; sendAt: string; canEdit: boolean; canSkip: boolean };

/** The countdown and the Undo or Stop button, and keeps the page up to date while a campaign is active. */
export function CampaignProgress({ id, status, sendAt, canEdit, canSkip }: Props) {
  const router = useRouter();
  // Empty until the page is running in the browser, because the server's clock is not the visitor's.
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const update = (): void =>
      setSecondsLeft(Math.max(0, Math.ceil((new Date(sendAt).getTime() - Date.now()) / 1000)));
    const first = setTimeout(update, 0);
    const clock = setInterval(update, 1000);
    const refresh = setInterval(() => {
      // Checking a campaign scheduled for next week every few seconds would be pointless.
      if (new Date(sendAt).getTime() - Date.now() < 10 * 60_000) router.refresh();
    }, 5000);
    return () => {
      clearTimeout(first);
      clearInterval(clock);
      clearInterval(refresh);
    };
  }, [sendAt, router]);

  function run(action: (id: string) => Promise<Result<null>>): void {
    setError("");
    startTransition(async () => {
      try {
        const result = await action(id);
        if (!result.ok) setError(result.error);
      } catch {
        setError("We couldn't reach Patchmade, so this may still send. Check your connection and try again now.");
      }
    });
  }

  const waiting = status === "scheduled";
  const soon = secondsLeft !== null && secondsLeft < 3600;
  const clock = soon ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}` : "";

  return (
    <div className="relative mt-6 flex overflow-hidden flex-wrap items-center justify-between gap-4 rounded-xl bg-accent p-5 text-ink sm:p-8">
      {/* role="timer" isn't read out every second, which would make the page unusable with a screen reader. */}
      <p role="timer" className="font-display text-[min(2.25rem,12.5vw)] leading-tight sm:text-5xl font-bold tracking-tight tabular-nums">
        {!waiting && "Sending now"}
        {waiting && soon && secondsLeft > 0 && `Sends in ${clock}`}
        {waiting && soon && secondsLeft === 0 && "Starting within a minute"}
        {waiting && !soon && "Waiting for its time"}
      </p>
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={pending} onClick={() => run(stopCampaign)} className={buttonStyles.onAccent}>
            <Icon name="undo" />
            {waiting ? "Undo: don't send this" : "Stop sending"}
          </button>
          {waiting && canSkip && (
            <button
              type="button"
              disabled={pending}
              onClick={() => run(skipWait)}
              className="min-h-13 cursor-pointer rounded-md border-2 border-ink px-5 text-lg font-bold transition-[background-color,transform] duration-150 not-disabled:hover:bg-ink/10 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Skip the wait
            </button>
          )}
        </div>
      )}
      {/* The five minutes running out. Longer waits have nothing to show yet. */}
      {waiting && secondsLeft !== null && secondsLeft <= 300 && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-2 origin-left bg-ink transition-transform duration-1000 ease-linear"
          style={{ transform: `scaleX(${secondsLeft / 300})` }}
        />
      )}
      <div role="alert" className="basis-full empty:hidden">
        {error && <p className="rounded-md bg-white px-4 py-3 font-semibold text-bad">{error}</p>}
      </div>
    </div>
  );
}
