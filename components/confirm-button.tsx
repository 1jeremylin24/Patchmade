"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { ErrorNote } from "@/components/notice";

type Outcome = { ok: true } | { ok: false; error: string };
type Props = {
  label: string;
  /** What screen readers hear, when the visible label alone is unclear in a list. */
  fullLabel: string;
  question: string;
  consequence: string;
  action: () => Promise<Outcome>;
};

/** A button that says what will happen and asks first. For anything that can't be undone. */
export function ConfirmButton({ label, fullLabel, question, consequence, action }: Props) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function confirm(): void {
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) dialog.current?.close();
        else setError(result.error);
      } catch {
        setError("We couldn't reach Patchmade. Check your connection and try again.");
      }
    });
  }

  return (
    <>
      <Button
        kind="quiet"
        aria-label={fullLabel}
        onClick={() => {
          setError("");
          dialog.current?.showModal();
        }}
      >
        {label}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl bg-white p-6 text-ink shadow-2xl backdrop:bg-ink/60 sm:p-8"
      >
        <h2 id={titleId} className="text-2xl leading-tight font-bold break-words">
          {question}
        </h2>
        <p className="mt-3 text-muted">{consequence}</p>
        <div role="alert">{error && <ErrorNote>{error}</ErrorNote>}</div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button disabled={pending} onClick={confirm}>
            {pending ? "Working..." : label}
          </Button>
          <Button kind="secondary" disabled={pending} onClick={() => dialog.current?.close()}>
            Cancel
          </Button>
        </div>
      </dialog>
    </>
  );
}
