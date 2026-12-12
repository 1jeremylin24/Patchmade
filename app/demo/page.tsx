import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button-link";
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
    <SimplePage title="Try the demo">
      <p className="mt-4 text-lg leading-relaxed text-muted">
        You&apos;ll get a private workspace for a made-up community garden, with made-up contacts. You don&apos;t need an
        account.
      </p>
      <ul className="mt-6 space-y-3">
        {promises.map((promise) => (
          <li key={promise} className="flex gap-3">
            <Icon name="check" className="mt-0.5 size-5 text-ok" />
            {promise}
          </li>
        ))}
      </ul>
      <div className="mt-8">
        <StartDemo />
      </div>
      <p className="mt-12 border-t border-line pt-6 text-muted">
        Presenting Patchmade?{" "}
        <Link href="/login" className="text-accent-ink underline">
          Sign in
        </Link>
      </p>
    </SimplePage>
  );
}
