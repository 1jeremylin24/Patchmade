import Link from "next/link";
import { ButtonLink } from "@/components/button-link";

const steps = [
  ["Upload", "Drop in a CSV of contacts. Patchmade checks the columns and removes duplicates."],
  ["Write", "Save reusable templates with merge fields like {{first_name}}."],
  ["Send", "Pick a list and a template, then send or schedule the campaign."],
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 sm:px-8">
      <header className="flex items-center justify-between border-b border-line py-5">
        <span className="font-mono text-sm font-semibold tracking-tight">patchmade</span>
        <nav aria-label="Site">
          <Link href="/status" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
            System status
          </Link>
        </nav>
      </header>

      <main id="main" className="flex-1 py-16 sm:py-24">
        <p className="font-mono text-xs uppercase tracking-widest text-accent">Mass email for companies</p>
        <h1 className="mt-4 text-5xl font-semibold tracking-tight sm:text-6xl">Patchmade</h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
          Upload a CSV, organize your contacts, and send campaigns from templates your whole team can reuse.
        </p>
        <div className="mt-8">
          <ButtonLink href="/dashboard">
            Get started <span aria-hidden="true">→</span>
          </ButtonLink>
        </div>

        {/* A plain numbered list instead of feature cards. */}
        <ol className="mt-20 divide-y divide-line border-y border-line">
          {steps.map(([title, body], i) => (
            <li key={title} className="grid gap-1 py-5 sm:grid-cols-[4rem_8rem_1fr] sm:gap-4">
              <span className="font-mono text-sm text-muted">0{i + 1}</span>
              <span className="font-semibold">{title}</span>
              <span className="text-muted">{body}</span>
            </li>
          ))}
        </ol>
      </main>

      <footer className="border-t border-line py-6 font-mono text-xs text-muted">Patchmade · class project</footer>
    </div>
  );
}
