import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button-link";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Keep this honest: move a feature out of this list only when it works on the live site.
const planned = [
  ["Unsubscribe", "A one-click way for people to leave a list, with no sign-in."],
  ["Share", "Ask a second person to approve a campaign before it goes out."],
  ["Send", "Real email, once we can do it safely."],
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 sm:px-8">
      <header className="flex items-center justify-between border-b border-line py-5">
        <span className="font-mono text-sm font-semibold tracking-tight">patchmade</span>
        <nav aria-label="Site" className="flex gap-5">
          <a href={REPO_URL} className="py-1 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
            Code on GitHub
          </a>
          <Link href="/status" className="py-1 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
            Status
          </Link>
        </nav>
      </header>

      <main id="main" className="flex-1 py-16 sm:py-24">
        <p className="font-mono text-sm text-accent">In development. It can&apos;t send email yet.</p>
        <h1 className="mt-4 max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Email campaigns you can check before they go out
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
          Patchmade will help small organizations email their contacts without sending the wrong thing to the wrong
          people. It&apos;s a class project, and we&apos;re building it in the open.
        </p>
        <div className="mt-8">
          <ButtonLink href="/demo">Try the early demo</ButtonLink>
        </div>

        <h2 className="mt-20 text-xl font-semibold tracking-tight">What works now</h2>
        <p className="mt-2 max-w-xl text-muted">
          Importing contacts. Upload a CSV of test addresses and get a plain summary: who is ready, who looks mistyped,
          and who unsubscribed and stays off. You can search your contacts, export them, and stop emailing someone for
          good.
        </p>
        <p className="mt-3 max-w-xl text-muted">
          Writing templates. Build an email from simple blocks, preview it on a phone or as plain text, and see what to
          fix, such as a missing image description.
        </p>
        <p className="mt-3 max-w-xl text-muted">
          Practice campaigns. See who would get an email and what looks wrong, send it, and change your mind for five
          minutes. Sending is simulated, and so is the report that follows.
        </p>

        <h2 className="mt-12 text-xl font-semibold tracking-tight">What we plan to build next</h2>
        <p className="mt-2 text-muted">None of this works yet. We&apos;ll update this page as each part does.</p>
        {/* A plain numbered list instead of feature cards. */}
        <ol className="mt-6 divide-y divide-line border-y border-line">
          {planned.map(([title, body], i) => (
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
