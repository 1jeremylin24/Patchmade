"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { stopCampaign } from "../actions";

type Props = { id: string; status: "scheduled" | "sending"; sendAt: string; canEdit: boolean };

/** The countdown and the Undo or Stop button, and keeps the page up to date while a campaign is active. */
export function CampaignProgress({ id, status, sendAt, canEdit }: Props) {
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

  function stop(): void {
    setError("");
    startTransition(async () => {
      try {
        const result = await stopCampaign(id);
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
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-md border border-accent bg-surface p-4">
      {/* role="timer" isn't read out every second, which would make the page unusable with a screen reader. */}
      <p role="timer" className="font-semibold">
        {!waiting && "Sending now"}
        {waiting && soon && secondsLeft > 0 && `Sends in ${clock}`}
        {waiting && soon && secondsLeft === 0 && "Starting within a minute"}
        {waiting && !soon && "Waiting for its time"}
      </p>
      {canEdit && (
        <Button disabled={pending} onClick={stop}>
          {pending ? "Stopping..." : waiting ? "Undo: don't send this" : "Stop sending"}
        </Button>
      )}
      <div role="alert" className="basis-full empty:hidden">
        {error && <p className="text-sm text-bad">{error}</p>}
      </div>
    </div>
  );
}
