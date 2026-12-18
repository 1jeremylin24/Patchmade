"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { AudienceDots } from "@/components/audience-dots";
import { CheckRow, ErrorNote } from "@/components/notice";
import { Button, fieldStyles } from "@/components/button";
import { plainSubject } from "@/lib/email";
import { checkCampaign, createCampaign, type CampaignCheck } from "../actions";

type Option = { id: string; name: string };
const OFFLINE = "We couldn't reach Patchmade. Check your connection and try again.";
const people = (count: number): string => `${count.toLocaleString("en-US")} ${count === 1 ? "person" : "people"}`;

type Props = { templates: Option[]; lists: Option[]; chosen?: string; chosenList?: string };

export function CampaignForm({ templates, lists, chosen, chosenList }: Props) {
  // With only one to choose from, it's already chosen.
  const [template, setTemplate] = useState(chosen ?? (templates.length === 1 ? templates[0]!.id : ""));
  const [list, setList] = useState(chosenList ?? (lists.length === 1 ? lists[0]!.id : ""));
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
          <label htmlFor="template" className="font-semibold">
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
          <label htmlFor="list" className="font-semibold">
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
          <legend className="font-semibold">When</legend>
          <div className="mt-1 grid gap-3 sm:grid-cols-2">
            {(["now", "later"] as const).map((option) => (
              <label
                key={option}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-ink/45 px-4 py-3 leading-snug transition-colors duration-150 hover:border-ink has-checked:border-ink has-checked:bg-accent-soft has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
              >
                <input
                  type="radio"
                  name="when"
                  checked={when === option}
                  onChange={() => update(() => setWhen(option))}
                  className="size-5 shrink-0 accent-ink"
                />
                {option === "now" ? "Now, after five minutes to change your mind" : "Later"}
              </label>
            ))}
          </div>
          {when === "later" && (
            <div className="mt-4">
              <label htmlFor="time" className="font-semibold">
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
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>

      {check && audience && (
        <section aria-labelledby="check" className="swap-in relative mt-10 rounded-xl border-2 border-ink p-5 sm:p-8">
          <h2 id="check" ref={result} tabIndex={-1} className="font-display text-[min(2.25rem,12.5vw)] leading-tight font-bold tracking-tight outline-none sm:text-5xl">
            {audience.recipients > 0 ? `This goes to ${people(audience.recipients)}` : "There's nobody to send this to"}
          </h2>
          <p className="mt-2 mb-5 break-words text-muted">Subject: {plainSubject(check.subject) || "(none yet)"}</p>
          <AudienceDots getting={audience.recipients} skipped={audience.blocked} />
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {[...errors, ...warnings].map((issue, i) => (
              <CheckRow key={i} level={issue.level}>
                {issue.message}
              </CheckRow>
            ))}
            {audience.emailed_recently > 0 && (
              <CheckRow level="warning">
                you emailed {people(audience.emailed_recently)} of these in the last 24 hours, or they&apos;re already
                waiting for another campaign.
              </CheckRow>
            )}
            {audience.blocked > 0 && (
              <CheckRow level="info">
                {people(audience.blocked)} on this list unsubscribed or {audience.blocked === 1 ? "is" : "are"} blocked,
                and will be skipped.
              </CheckRow>
            )}
            {audience.nameless > 0 && audience.recipients > 0 && (
              <CheckRow level="info">
                {people(audience.nameless)} {audience.nameless === 1 ? "has" : "have"} no first name, so they&apos;ll see
                your fallback word.
              </CheckRow>
            )}
          </ul>
          {canSend && warnings.length === 0 && audience.emailed_recently === 0 && (
            <p
              aria-hidden="true"
              className="stamp pointer-events-none mt-6 w-fit -rotate-6 rounded-lg border-4 border-ok bg-white px-3 py-1 font-display text-2xl font-bold text-ok sm:absolute sm:-top-7 sm:right-6 sm:mt-0"
            >
              Good to go
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3">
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
