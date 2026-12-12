"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button, fieldStyles } from "@/components/button";
import { checkCampaign, createCampaign, type CampaignCheck } from "../actions";

type Option = { id: string; name: string };
const OFFLINE = "We couldn't reach Patchmade. Check your connection and try again.";
const people = (count: number): string => `${count.toLocaleString("en-US")} ${count === 1 ? "person" : "people"}`;

export function CampaignForm({ templates, lists }: { templates: Option[]; lists: Option[] }) {
  const [template, setTemplate] = useState("");
  const [list, setList] = useState("");
  const [when, setWhen] = useState<"now" | "later">("now");
  const [time, setTime] = useState("");
  const [check, setCheck] = useState<CampaignCheck | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  // Sent with every attempt, so a double click or a retry can't create a second campaign.
  const [requestKey] = useState(() => crypto.randomUUID());
  const result = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (check) result.current?.focus();
  }, [check]);

  // Any change makes the last check out of date, so it has to be run again.
  function update(change: () => void): void {
    change();
    setCheck(null);
    setError("");
  }

  function runCheck(): void {
    setError("");
    startTransition(async () => {
      try {
        const response = await checkCampaign(template, list);
        if (response.ok) setCheck(response.data);
        else setError(response.error);
      } catch {
        setError(OFFLINE);
      }
    });
  }

  function send(): void {
    setError("");
    // The field holds the visitor's own local time. This turns it into an exact moment.
    const chosen = when === "later" ? new Date(time) : null;
    if (chosen && (Number.isNaN(chosen.getTime()) || chosen.getTime() <= Date.now())) {
      return setError("Choose a date and time in the future.");
    }
    startTransition(async () => {
      try {
        // On success the server opens the campaign's page, so there is only an error to handle.
        const response = await createCampaign({ requestKey, template, list, sendAt: chosen?.toISOString() ?? null });
        if (response) setError(response.error);
      } catch {
        setError(`${OFFLINE} It's safe to press the button again: you won't send twice.`);
      }
    });
  }

  const errors = check?.issues.filter((issue) => issue.level === "error") ?? [];
  const warnings = check?.issues.filter((issue) => issue.level === "warning") ?? [];
  const audience = check?.audience;
  const canSend = check !== null && errors.length === 0 && (audience?.recipients ?? 0) > 0;

  return (
    <div className="max-w-2xl">
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          runCheck();
        }}
      >
        <div>
          <label htmlFor="template" className="text-sm font-semibold">
            Template
          </label>
          <select
            id="template"
            required
            value={template}
            onChange={(e) => update(() => setTemplate(e.target.value))}
            className={`${fieldStyles} mt-1`}
          >
            <option value="">Choose one</option>
            {templates.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="list" className="text-sm font-semibold">
            Send to
          </label>
          <select
            id="list"
            required
            value={list}
            onChange={(e) => update(() => setList(e.target.value))}
            className={`${fieldStyles} mt-1`}
          >
            <option value="">Choose a list</option>
            {lists.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
        <fieldset>
          <legend className="text-sm font-semibold">When</legend>
          {(["now", "later"] as const).map((option) => (
            <label key={option} className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="radio"
                name="when"
                checked={when === option}
                onChange={() => update(() => setWhen(option))}
                className="size-5 accent-accent"
              />
              {option === "now" ? "Now, after five minutes to change your mind" : "Later"}
            </label>
          ))}
          {when === "later" && (
            <div className="mt-2">
              <label htmlFor="time" className="text-sm font-semibold">
                Date and time
              </label>
              <input
                id="time"
                type="datetime-local"
                required
                value={time}
                aria-describedby="time-help"
                onChange={(e) => update(() => setTime(e.target.value))}
                className={`${fieldStyles} mt-1`}
              />
              <p id="time-help" className="mt-1 text-sm text-muted">
                In your time zone ({Intl.DateTimeFormat().resolvedOptions().timeZone}). Up to 30 days ahead.
              </p>
            </div>
          )}
        </fieldset>
        <Button type="submit" kind={check ? "secondary" : "primary"} disabled={pending}>
          {pending && !check ? "Checking..." : check ? "Check again" : "Check before sending"}
        </Button>
      </form>

      <div role="alert">
        {error && <p className="mt-4 rounded-md border border-bad/30 bg-surface px-4 py-3 text-sm text-bad">{error}</p>}
      </div>

      {check && audience && (
        <section aria-labelledby="check" className="mt-10 border-t border-line pt-6">
          <h2 id="check" ref={result} tabIndex={-1} className="text-xl font-semibold outline-none">
            {audience.recipients > 0 ? `This goes to ${people(audience.recipients)}` : "There's nobody to send this to"}
          </h2>
          <p className="mt-2 break-words text-muted">Subject: {check.subject || "(none yet)"}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {audience.blocked > 0 && (
              <li>
                {people(audience.blocked)} on this list unsubscribed or {audience.blocked === 1 ? "is" : "are"} blocked,
                and will be skipped.
              </li>
            )}
            {audience.emailed_recently > 0 && (
              <li>
                <strong className="text-accent-ink">Worth a look:</strong> you emailed{" "}
                {people(audience.emailed_recently)} of these in the last 24 hours, or they&apos;re already waiting for
                another campaign.
              </li>
            )}
            {audience.nameless > 0 && audience.recipients > 0 && (
              <li>
                {people(audience.nameless)} {audience.nameless === 1 ? "has" : "have"} no first name, so they&apos;ll see
                your fallback word.
              </li>
            )}
            {[...errors, ...warnings].map((issue, i) => (
              <li key={i} className="break-words">
                <strong className={issue.level === "error" ? "text-bad" : "text-accent-ink"}>
                  {issue.level === "error" ? "Fix before sending:" : "Worth a look:"}
                </strong>{" "}
                {issue.message}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            {canSend && (
              <Button disabled={pending} onClick={send}>
                {pending ? "Working..." : `${when === "now" ? "Send to" : "Schedule for"} ${people(audience.recipients)}`}
              </Button>
            )}
            <Link
              href={`/dashboard/templates/${template}`}
              className="inline-flex min-h-11 items-center text-sm text-accent-ink underline"
            >
              Edit the template
            </Link>
          </div>
          {canSend && <p className="mt-3 text-sm text-muted">This is a demo, so sending is simulated. No email goes out.</p>}
        </section>
      )}
    </div>
  );
}
