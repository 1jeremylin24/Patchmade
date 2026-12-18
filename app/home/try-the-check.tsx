"use client";

import { useEffect, useRef, useState } from "react";
import { buttonStyles } from "@/components/button";
import { Icon } from "@/components/icons";
import { checkTemplate } from "@/lib/email";
import type { Template } from "@/lib/template-schema";

const sender = { name: "Riverside Community Garden", postal_address: "100 Example Street, Springfield" };

type Draft = { subject: string; greeting: string; label: string };
const MISTAKES: Draft = { subject: "Re: Spring planting day", greeting: "Hi {{first_name}},", label: "Click here" };
const FIXED: Draft = { subject: "Spring planting day", greeting: "Hi {{first_name|there}},", label: "Tell us you're coming" };
const PARTS = ["subject", "greeting", "label"] as const;
type Part = (typeof PARTS)[number];

const FIXES: Record<Part, { title: string; why: string; button: string; done: string }> = {
  subject: {
    title: "The subject starts with “Re:”",
    why: "It isn't a reply, so it would mislead people.",
    button: "Remove it",
    done: "The subject is honest",
  },
  greeting: {
    title: "George has no first name",
    why: "The greeting would read “Hi ,”",
    button: "Add a fallback",
    done: "Everyone gets a proper greeting",
  },
  label: {
    title: "The button says “Click here”",
    why: "Say where it goes, so everyone can tell.",
    button: "Reword it",
    done: "The button says what it does",
  },
};

// George's name is missing from the list, which is the mistake. Hana unsubscribed.
const NO_NAME = "George";
const LEFT = "Hana";
const PEOPLE = ["Amara", "Ben", "Chitra", "Diego", "Elin", "Farah", NO_NAME, LEFT];

function toTemplate(draft: Draft): Template {
  return {
    name: "Planting day",
    subject: draft.subject,
    preheader: "",
    blocks: [
      { type: "text", text: draft.greeting },
      { type: "button", label: draft.label, url: "https://example.com/planting-day" },
    ],
  };
}

/**
 * A working piece of the product: the same check the app runs before a campaign, on an email with mistakes
 * in it. Each name along the bottom shows the email as that person would get it.
 */
export function TryTheCheck({ next }: { next: React.ReactNode }) {
  const [draft, setDraft] = useState(MISTAKES);
  const [reader, setReader] = useState(NO_NAME);
  const panel = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  const problems = checkTemplate(toTemplate(draft), sender).length;
  const ready = problems === 0;
  const isFixed = (part: Part): boolean => draft[part] === FIXED[part];

  // The button someone just pressed disappears, so move them to the next thing to do.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    panel.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
  }, [draft]);

  function change(nextDraft: Draft): void {
    moveFocus.current = true;
    setReader(NO_NAME);
    setDraft(nextDraft);
  }

  const name = reader === NO_NAME ? (isFixed("greeting") ? "there" : "") : reader;

  return (
    <div id="try" className="scroll-mt-24 rounded-xl bg-white text-ink shadow-[0_28px_60px_-24px_rgb(70_20_0/0.6)]">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="relative p-6 sm:p-9">
          {reader === LEFT ? (
            <div className="swap-in flex h-full min-h-56 flex-col justify-center">
              <p className="font-display text-3xl font-bold tracking-tight">Hana gets nothing</p>
              <p className="mt-2 max-w-sm text-lg leading-relaxed text-muted">
                Hana unsubscribed last year. Patchmade remembers that, even if the same address turns up in a new
                spreadsheet.
              </p>
            </div>
          ) : (
            <>
              <p className="border-b border-line pb-4 text-xl font-bold break-words sm:text-2xl">
                <span className="sr-only">Subject: </span>
                <span className="marked mark-in" data-fixed={isFixed("subject")} style={{ "--wait": "350ms" }}>
                  {isFixed("subject") ? "" : "Re:"}
                </span>{" "}
                Spring planting day
              </p>
              <div className="space-y-4 pt-5 text-lg leading-relaxed">
                <p>
                  <span
                    key={reader}
                    className={`inline-block ${reader === NO_NAME ? "marked mark-in" : "swap-in"}`}
                    data-fixed={isFixed("greeting")}
                    style={{ "--wait": reader === NO_NAME ? "600ms" : "0ms" }}
                  >
                    Hi {name},
                  </span>
                </p>
                <p>Join us on Saturday at 10 am to plant this year&apos;s vegetables. You don&apos;t need any experience.</p>
                {/* Part of the picture of an email, so it isn't a real control. */}
                <p className="pt-1">
                  <span className="inline-block rounded-md border-2 border-ink px-4 py-2 text-base font-bold">
                    <span className="marked mark-in" data-fixed={isFixed("label")} style={{ "--wait": "800ms" }}>
                      {draft.label}
                    </span>
                  </span>
                </p>
              </div>
            </>
          )}
          {ready && reader !== LEFT && (
            <p
              aria-hidden="true"
              className="stamp pointer-events-none mt-6 ml-auto w-fit -rotate-6 rounded-lg border-4 border-ok px-3 py-1 font-display text-2xl font-bold text-ok sm:absolute sm:right-9 sm:bottom-9 sm:m-0 sm:text-3xl"
            >
              Good to go
            </p>
          )}
        </div>

        <div ref={panel} className="flex flex-col border-t border-line bg-wash p-6 sm:p-9 lg:rounded-tr-xl lg:border-t-0 lg:border-l">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            <span role="status">
              {ready && "Ready for 7 people"}
              {problems === 1 && "1 thing to fix"}
              {problems > 1 && `${problems} things to fix`}
            </span>
          </h2>
          <ul className="mt-3 divide-y divide-line">
            {PARTS.map((part) => (
              <li key={part} className="flex flex-wrap items-center gap-3 py-3.5 sm:flex-nowrap">
                <Icon
                  key={String(isFixed(part))}
                  name={isFixed(part) ? "check" : "alert"}
                  className={`swap-in size-6 ${isFixed(part) ? "text-ok" : "text-accent-ink"}`}
                />
                <div className="min-w-0 flex-1 max-sm:basis-[calc(100%-2.25rem)]">
                  <p className={isFixed(part) ? "text-muted" : "font-bold"}>
                    {isFixed(part) ? FIXES[part].done : FIXES[part].title}
                  </p>
                  {!isFixed(part) && <p className="text-sm text-muted">{FIXES[part].why}</p>}
                </div>
                {!isFixed(part) && (
                  <button
                    type="button"
                    onClick={() => change({ ...draft, [part]: FIXED[part] })}
                    className={`${buttonStyles.secondary} max-sm:ml-9 sm:shrink-0`}
                  >
                    {FIXES[part].button}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {ready && (
            <div className="swap-in mt-auto pt-4">
              <div className="flex flex-wrap items-center gap-3">
                {next}
                <button type="button" onClick={() => change(MISTAKES)} className={buttonStyles.secondary}>
                  Put the mistakes back
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tear-off tabs, like the bottom of a flyer: one for each person on the list. */}
      <div className="border-t-2 border-dashed border-ink/35">
        <p id="readers" className="sr-only">
          See the email as each person gets it
        </p>
        <ul aria-labelledby="readers" className="grid grid-cols-4 lg:grid-cols-8 [&_span]:wrap-anywhere">
          {PEOPLE.map((person, i) => (
            <li
              key={person}
              className="border-ink/35 not-last:border-r-2 not-last:border-dashed max-lg:nth-[-n+4]:border-b-2 max-lg:nth-[4]:border-r-0"
            >
              <button
                type="button"
                aria-pressed={reader === person}
                onClick={() => setReader(person)}
                className={`tab h-full w-full cursor-pointer px-1 py-3 text-center leading-tight ${i === 4 ? "max-lg:rounded-bl-xl" : ""} ${i === 0 ? "lg:rounded-bl-xl" : ""} ${i === 7 ? "rounded-br-xl" : ""}`}
              >
                <span className={`font-bold ${person === LEFT ? "line-through decoration-2" : ""}`}>{person}</span>
                <span className="block text-sm">{person === LEFT ? "opted out" : "gets it"}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
