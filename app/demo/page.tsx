import type { Metadata } from "next";
import Link from "next/link";
import { StartDemo } from "./forms";

export const metadata: Metadata = {
  title: "Demo",
  description: "Try Patchmade with invented contacts. No email address needed, and no email is sent.",
  robots: { index: false }, // until the demo is finished
};

export default function DemoPage() {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16 sm:py-24">
      <Link href="/" className="font-mono text-sm font-semibold">
        patchmade
      </Link>
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">Try the demo</h1>
      <p className="mt-3 text-muted">
        You&apos;ll get a private workspace for a made-up community garden, with made-up contacts. You don&apos;t need an
        account.
      </p>
      <ul className="mt-6 list-disc space-y-2 pl-5">
        <li>No email is ever sent.</li>
        <li>It only accepts test addresses, so please don&apos;t enter real people&apos;s details.</li>
        <li>We delete the workspace after 24 hours.</li>
      </ul>
      <div className="mt-8">
        <StartDemo />
      </div>
      <p className="mt-10 border-t border-line pt-6 text-sm text-muted">
        Presenting Patchmade?{" "}
        <Link href="/login" className="text-accent-ink underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
