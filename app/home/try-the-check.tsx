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

const PEOPLE = ["Amara", "Ben", "Chitra", "Diego", "Elin", "Farah", "George"];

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

/** A working piece of the product: the same check the app runs before a campaign, on an email with mistakes in it. */
export function TryTheCheck() {
  const [draft, setDraft] = useState(MISTAKES);
  const panel = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  const problems = checkTemplate(toTemplate(draft), sender).length;
  const isFixed = (part: Part): boolean => draft[part] === FIXED[part];

  // The button someone just pressed disappears, so move them to the next thing to do.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    panel.current?.querySelector<HTMLElement>("button")?.focus();
  }, [draft]);

  function change(next: Draft): void {
    moveFocus.current = true;
    setDraft(next);
  }

  return (
    <div id="try" className="scroll-mt-6 overflow-hidden rounded-xl bg-white text-ink shadow-[0_24px_60px_-20px_rgb(60_18_0/0.55)]">
      <div className="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="p-6 sm:p-9">
          <p className="border-b border-line pb-4 text-xl font-bold break-words sm:text-2xl">
            <span className="sr-only">Subject: </span>
            <span className="marked" data-fixed={isFixed("subject")}>
              {isFixed("subject") ? "" : "Re:"}
            </span>{" "}
            Spring planting day
          </p>
          <div className="space-y-4 pt-5 text-lg leading-relaxed">
            <p>
              <span className="marked" data-fixed={isFixed("greeting")}>
                {isFixed("greeting") ? "Hi there," : "Hi ,"}
              </span>
            </p>
            <p>Join us on Saturday at 10 am to plant this year&apos;s vegetables. You don&apos;t need any experience.</p>
            {/* Part of the picture of an email, so it isn't a real control. */}
            <p className="pt-1">
              <span className="inline-block rounded-md border-2 border-ink px-4 py-2 text-base font-bold">
                <span className="marked" data-fixed={isFixed("label")}>
                  {draft.label}
                </span>
              </span>
            </p>
          </div>
        </div>

        <div ref={panel} className="flex flex-col border-t border-line bg-wash p-6 sm:p-9 lg:border-t-0 lg:border-l">
          <h2 className="font-display text-2xl font-bold tracking-tight">
            <span role="status">
              {problems === 0 && "Ready for 7 people"}
              {problems === 1 && "1 thing to fix"}
              {problems > 1 && `${problems} things to fix`}
            </span>
          </h2>
          <ul className="mt-4 divide-y divide-line">
            {PARTS.map((part) => (
              <li key={part} className="flex flex-wrap items-center gap-3 py-3.5 sm:flex-nowrap">
                <Icon
                  name={isFixed(part) ? "check" : "alert"}
                  className={`size-6 ${isFixed(part) ? "text-ok" : "text-accent"}`}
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
                    className={`${buttonStyles.secondary} shrink-0 max-sm:ml-9`}
                  >
                    {FIXES[part].button}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {problems === 0 && (
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
              <p className="text-sm text-muted">Every email then waits five minutes, so you can still undo it.</p>
              <button type="button" onClick={() => change(MISTAKES)} className={buttonStyles.secondary}>
                Put the mistakes back
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tear-off tabs, like the bottom of a flyer: one for each person on the list. */}
      <ul aria-label="Who gets this email" className="grid grid-cols-4 border-t-2 border-dashed border-ink/35 lg:grid-cols-8">
        {PEOPLE.map((name) => (
          <li
            key={name}
            className="border-ink/35 px-1 py-3 text-center leading-tight not-last:border-r-2 not-last:border-dashed max-lg:nth-[-n+4]:border-b-2 max-lg:nth-[4]:border-r-0"
          >
            <span className="font-bold">{name}</span>
            <span className="block text-sm text-muted">gets it</span>
          </li>
        ))}
        <li className="bg-ink px-1 py-3 text-center leading-tight text-white">
          <s className="font-bold decoration-2">Hana</s>
          <span className="block text-sm">opted out</span>
        </li>
      </ul>
    </div>
  );
}
