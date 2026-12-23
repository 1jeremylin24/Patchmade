import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button-link";
import { FeedbackLink } from "@/components/feedback-link";
import { Icon } from "@/components/icons";
import { SimplePage } from "@/components/simple-page";
import { DEMO_OPEN } from "@/lib/site";
import { StartDemo } from "./forms";

export const metadata: Metadata = {
  title: "Demo",
  description: "Try Patchmade with invented contacts. No email address needed, and no email is sent.",
  robots: { index: false }, // until the demo is finished
};

const promises = [
  "No email is ever sent.",
  "It only accepts test addresses, so please don't enter real people's details.",
  "We delete your workspace after 24 hours.",
];

const steps = [
  ["Import a messy list", "Ten rows, and six of them have a problem."],
  ["Write an email", "Start from a newsletter and change what you like."],
  ["Check who gets it", "One person unsubscribed. See what happens to them."],
  ["Send it, then panic", "You have five minutes to take it back."],
] as const;

function WhatYouDo() {
  return (
    <section aria-labelledby="what" className="overflow-hidden rounded-xl bg-accent">
      <div className="p-6 sm:p-9">
        <h2 id="what" className="font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          What you&apos;ll do
        </h2>
        <ol className="mt-5 space-y-5">
          {steps.map(([name, detail], i) => (
            <li key={name} className="flex gap-4">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-ink font-display text-lg font-bold text-white">
                {i + 1}
              </span>
              <p>
                <strong className="block text-lg leading-snug">{name}</strong>
                {detail}
              </p>
            </li>
          ))}
        </ol>
      </div>
      <p className="border-t-2 border-dashed border-ink/50 px-6 py-4 font-semibold sm:px-9">
        No email goes out, so you can&apos;t embarrass anyone.
      </p>
    </section>
  );
}

export default function DemoPage() {
  if (!DEMO_OPEN) {
    return (
      <SimplePage title="The demo isn't open yet">
        <p className="mt-4 text-lg leading-relaxed text-muted">
          It&apos;s built, and we&apos;re testing it now. Until then, you can fix a real example on the home page, with the
          same check the app uses.
        </p>
        <div className="mt-8">
          <ButtonLink href="/#try">Fix the example email</ButtonLink>
        </div>
      </SimplePage>
    );
  }
  return (
    <SimplePage title="Try the demo" aside={<WhatYouDo />}>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        You&apos;ll get a private workspace for a made-up community garden, with made-up contacts. You don&apos;t need an
        account.
      </p>
      {/* Beside the button on purpose: terms only count if people can see them before they agree.
          Both come before the promises, so the button is on a phone's first screen. */}
      <p className="mt-6 rounded-lg bg-wash p-4">
        By pressing &ldquo;Start the demo&rdquo; you agree to the{" "}
        <Link href="/terms" className="font-semibold text-accent-ink underline">
          Terms
        </Link>
        . The{" "}
        <Link href="/privacy" className="font-semibold text-accent-ink underline">
          Privacy page
        </Link>{" "}
        says what we store.
      </p>
      <div className="mt-6">
        <StartDemo />
      </div>
      <ul className="mt-6 space-y-3">
        {promises.map((promise) => (
          <li key={promise} className="flex gap-3">
            <Icon name="check" className="mt-0.5 size-5 text-ok" />
            {promise}
          </li>
        ))}
      </ul>
      <p className="mt-6 flex flex-wrap items-center gap-x-1.5 text-muted [&_a]:text-accent-ink">
        Something not working? <FeedbackLink>Tell us what happened</FeedbackLink>
      </p>
      <p className="mt-6 border-t border-line pt-6 text-muted">
        Presenting Patchmade?{" "}
        <Link href="/login" className="text-accent-ink underline">
          Sign in
        </Link>
      </p>
    </SimplePage>
  );
}
