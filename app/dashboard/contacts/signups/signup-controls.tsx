"use client";

import { useState, useTransition } from "react";
import { Button, fieldStyles } from "@/components/button";
import { ConfirmButton } from "@/components/confirm-button";
import { LocalTime } from "@/components/local-time";
import { ErrorNote } from "@/components/notice";
import type { SignupRequest } from "@/lib/signups";
import { decide, decideAll, turnSignupPage } from "./actions";

/** The on/off switch and the address to share. `url` is null while the page is off. */
export function PageSwitch({ url, canEdit }: { url: string | null; canEdit: boolean }): React.JSX.Element {
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function turnOn(): void {
    setError("");
    startTransition(async () => {
      const result = await turnSignupPage(true, false);
      if (!result.ok) setError(result.error);
    });
  }
  async function copy(): Promise<void> {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The address is in a field that selects itself, so it can still be copied by hand.
    }
  }

  if (!url) {
    return (
      <div className="mt-3">
        <p className="max-w-xl text-muted">
          The sign-up page is off. Turn it on to get an address you can put in a newsletter, on a flyer or in a message.
        </p>
        {canEdit && (
          <>
            <Button className="mt-4" disabled={pending} onClick={turnOn}>
              {pending ? "Turning on..." : "Turn on the sign-up page"}
            </Button>
            <div role="alert">{error && <ErrorNote>{error}</ErrorNote>}</div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3">
      <label htmlFor="share-link" className="font-semibold">
        Your sign-up page address
      </label>
      <div className="mt-1 flex flex-wrap gap-3">
        <input
          id="share-link"
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className={`${fieldStyles} min-w-0 flex-1 basis-72`}
        />
        <Button kind="secondary" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </Button>
        <a href={url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center px-2 font-semibold text-accent-ink underline">
          Open it<span className="sr-only"> in a new tab</span>
        </a>
      </div>
      <p className="mt-2 text-sm text-muted" role="status">
        {copied ? "Copied to your clipboard." : "Anyone with this address can ask to join. Nobody is added until you approve them."}
      </p>
      {canEdit && (
        <div className="mt-4 -ml-3 flex flex-wrap">
          <ConfirmButton
            label="Make a new link"
            fullLabel="Make a new link for the sign-up page"
            question="Make a new link?"
            consequence="The current address stops working straight away. Anyone you gave it to will need the new one."
            action={() => turnSignupPage(true, true)}
          />
          <ConfirmButton
            label="Turn off"
            fullLabel="Turn off the sign-up page"
            question="Turn off the sign-up page?"
            consequence="People who open the address will see that it doesn't work. If you turn it on again, you get a new address."
            action={() => turnSignupPage(false, false)}
          />
        </div>
      )}
    </div>
  );
}

/** The people waiting, each with Approve and Decline. */
export function RequestList({ requests, canEdit }: { requests: SignupRequest[]; canEdit: boolean }): React.JSX.Element {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function one(request: SignupRequest, approve: boolean): void {
    setNote("");
    setError("");
    startTransition(async () => {
      const result = await decide(request.id, approve);
      if (!result.ok) setError(result.error);
      else if (result.data === "blocked") setNote(`${request.email} is on your do-not-email list, so they weren't added.`);
      else if (result.data === "approved") setNote(`${request.email} was added to your Sign-ups list.`);
      else if (result.data === "declined") setNote(`${request.email} was declined.`);
    });
  }
  function everyone(): void {
    setNote("");
    setError("");
    startTransition(async () => {
      const result = await decideAll(true);
      if (!result.ok) setError(result.error);
      else
        setNote(
          `Added ${result.data.added} ${result.data.added === 1 ? "person" : "people"} to your Sign-ups list.${
            result.data.blocked ? ` ${result.data.blocked} on your do-not-email list weren't added.` : ""
          }`,
        );
    });
  }

  return (
    <div>
      <div role="status">{note && <p className="mt-3 rounded-md bg-accent-soft px-4 py-3 font-semibold">{note}</p>}</div>
      <div role="alert">{error && <ErrorNote>{error}</ErrorNote>}</div>
      {requests.length === 0 ? (
        <p className="mt-3 rounded-lg bg-wash px-6 py-10 text-center text-muted">
          Nobody is waiting. When someone asks to join, they show up here.
        </p>
      ) : (
        <>
          {canEdit && requests.length > 1 && (
            <Button className="mt-4" kind="secondary" disabled={pending} onClick={everyone}>
              Approve all {requests.length}
            </Button>
          )}
          <ul aria-label="People waiting" className="mt-3 divide-y divide-line border-y border-line">
            {requests.map((r) => {
              const name = `${r.first_name} ${r.last_name}`.trim();
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
                  <div className="min-w-0 flex-1 basis-64">
                    {name && <p className="text-lg font-bold break-words">{name}</p>}
                    <p className={name ? "break-all" : "text-lg font-bold break-all"}>{r.email}</p>
                    <p className="text-sm text-muted">
                      Asked <LocalTime iso={r.created_at} />
                    </p>
                  </div>
                  {canEdit && (
                    <div className="flex flex-wrap gap-2">
                      <Button kind="secondary" disabled={pending} aria-label={`Approve ${r.email}`} onClick={() => one(r, true)}>
                        Approve
                      </Button>
                      <Button kind="quiet" disabled={pending} aria-label={`Decline ${r.email}`} onClick={() => one(r, false)}>
                        Decline
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
