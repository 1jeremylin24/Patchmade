"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { blockContact, deleteContact } from "./actions";

type Action = "block" | "delete";

/** Block and Delete for one contact, each with a confirmation that says what will happen. */
export function ContactActions({ id, email, blocked }: { id: string; email: string; blocked: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState<Action>("delete");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function ask(next: Action): void {
    setAction(next);
    setError("");
    dialog.current?.showModal();
  }

  function confirm(): void {
    startTransition(async () => {
      try {
        const result = await (action === "block" ? blockContact(id) : deleteContact(id));
        if (result.ok) dialog.current?.close();
        else setError(result.error);
      } catch {
        setError("We couldn't reach Patchmade. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="flex gap-2">
      {!blocked && (
        <Button kind="secondary" aria-label={`Stop emailing ${email}`} onClick={() => ask("block")}>
          Stop emailing
        </Button>
      )}
      <Button kind="secondary" aria-label={`Delete ${email}`} onClick={() => ask("delete")}>
        Delete
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={`dialog-${id}`}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-md border border-line bg-surface p-6 text-ink backdrop:bg-ink/40"
      >
        <h2 id={`dialog-${id}`} className="font-semibold break-words">
          {action === "block" ? `Stop emailing ${email}?` : `Delete ${email}?`}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {action === "block"
            ? "They'll go on your do-not-email list for good, even if you import them again. You can't undo this."
            : blocked
              ? "Their details will be removed. They'll stay on your do-not-email list."
              : "Their details will be removed from every list. You can add them again later by importing them."}
        </p>
        <div role="alert">{error && <p className="mt-3 text-sm text-bad">{error}</p>}</div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button disabled={pending} onClick={confirm}>
            {pending ? "Working..." : action === "block" ? "Stop emailing" : "Delete"}
          </Button>
          <Button kind="secondary" disabled={pending} onClick={() => dialog.current?.close()}>
            Cancel
          </Button>
        </div>
      </dialog>
    </div>
  );
}
