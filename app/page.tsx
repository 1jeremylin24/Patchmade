import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/button";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { guessColumns, parseCsv, reviewRows } from "@/lib/contact-import";
import { MESSY_CONTACTS } from "@/lib/sample-contacts";
import { DEMO_OPEN, REPO_URL } from "@/lib/site";
import { TryTheCheck } from "./home/try-the-check";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Keep this honest. "Built" means it works in the demo. Move something here only once it does.
const built = [
  ["Importing contacts", "From a CSV file, with every problem explained."],
  ["Writing emails", "From simple blocks, with a phone and plain-text preview."],
  ["Checking a campaign", "Who gets it, who doesn't, and what to fix."],
  ["Undoing a send", "For five minutes, or stopping one partway."],
  ["Unsubscribing", "One click, no sign-in, and it lasts."],
] as const;
const planned = [
  ["Sending real email", "Today every send is practice. Nothing leaves Patchmade."],
  ["Approval by a second person", "For groups where one writes and another signs off."],
  ["Accounts for your group", "So your lists are there when you come back."],
] as const;

const questions = [
  [
    "Can I send email with it today?",
    DEMO_OPEN
      ? "No. You can practice the whole process with made-up contacts, but no email goes out. We'll say so here when that changes."
      : "No. You can try the checker at the top of this page now. A demo of the whole process, with made-up contacts, comes next. We'll say so here when real sending works.",
  ],
  [
    "What does it cost?",
    "Nothing now, because it's a class project. If it becomes a real service, the price will be on this page before anyone is asked to pay.",
  ],
  [
    "Why don't your reports show who opened an email?",
    "Because nobody can measure it reliably. Some mail apps open every message automatically, whether or not a person reads it. We show what was delivered, what bounced and who left.",
  ],
  [
    "Can I upload my real contact list?",
    DEMO_OPEN
      ? "Not yet. The demo refuses real addresses and only accepts test ones, such as name@example.com."
      : "Not yet. When the demo opens, it will refuse real addresses and only accept test ones, such as name@example.com.",
  ],
] as const;

// The real import code reading the real sample file, not a drawing of it.
function explainSample(): { row: number; name: string; email: string; verdict: string; ok: boolean }[] {
  const csv = parseCsv(MESSY_CONTACTS);
  const columns = guessColumns(csv);
  const { problems } = reviewRows(csv.rows, columns, { demo: true });
  return csv.rows.slice(0, 7).map(({ row, cells }) => {
    const email = cells[columns.email] ?? "";
    const problem = problems.find((p) => p.row === row);
    const unsubscribed = email === "ivan.petrov@example.com";
    let verdict = "Ready";
    if (unsubscribed) verdict = "Unsubscribed before, so this address stays off.";
    if (problem) verdict = problem.suggestion ? `Looks mistyped. Did you mean ${problem.suggestion}?` : problem.message;
    return { row, name: cells[0] ?? "", email, verdict, ok: !problem && !unsubscribed };
  });
}

export default function HomePage() {
  const main = DEMO_OPEN ? { href: "/demo", label: "Try the demo" } : { href: "#try", label: "Fix this email" };

  return (
    <>
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-4 sm:px-8">
        <Logo />
        <nav aria-label="Site" className="flex items-center gap-x-6 text-base font-semibold">
          <a href="#ready" className="py-2 hover:underline">
            What&apos;s ready
          </a>
          <a href="#questions" className="py-2 hover:underline">
            Questions
          </a>
          <a href={REPO_URL} className="hidden py-2 hover:underline sm:block">
            Code on GitHub
          </a>
        </nav>
      </header>

      <main id="main">
        <section className="bg-accent text-white">
          <div className="mx-auto max-w-7xl px-4 pt-10 pb-12 sm:px-8 sm:pt-14 lg:pb-16">
            <div className="grid items-end gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
              <h1 className="font-display text-[clamp(2.75rem,7.2vw,6rem)] leading-[0.95] font-bold tracking-[-0.035em]">
                Email your club without the mistakes
              </h1>
              <div>
                <p className="text-lg leading-relaxed sm:text-xl">
                  Patchmade checks your list and your message before anything goes out, then gives you five minutes to
                  change your mind.
                </p>
                <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Link href={main.href} className={buttonStyles.onAccent}>
                    {main.label}
                  </Link>
                  <span>In development. It can&apos;t send email yet.</span>
                </p>
              </div>
            </div>
            <div className="mt-9 sm:mt-12">
              <TryTheCheck />
            </div>
          </div>
        </section>

        <section aria-labelledby="list" className="mx-auto max-w-7xl px-4 py-20 sm:px-8 lg:py-28">
          <div className="max-w-3xl">
            <h2 id="list" className="font-display text-4xl leading-tight font-bold tracking-tight sm:text-5xl">
              Your spreadsheet, explained row by row
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">
              Contact lists are messy. Patchmade tells you what&apos;s wrong with each row in plain words, suggests a fix,
              and never changes an address without asking.
            </p>
          </div>
          <div className="mt-10 overflow-hidden rounded-xl border border-line">
            <table className="w-full text-left">
              <caption className="sr-only">A sample contact list with an explanation beside each row</caption>
              <thead className="bg-wash text-sm max-lg:sr-only">
                <tr>
                  <th scope="col" className="w-16 py-3 pl-5 font-semibold">Row</th>
                  <th scope="col" className="w-32 py-3 pr-4 font-semibold">Name</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Email in the file</th>
                  <th scope="col" className="w-[46%] py-3 pr-5 font-semibold">What Patchmade tells you</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {explainSample().map(({ row, name, email, verdict, ok }) => (
                  <tr key={row} className="max-lg:grid max-lg:grid-cols-[2.5rem_1fr] max-lg:px-4 max-lg:py-4">
                    <td className="py-3.5 pl-5 text-muted tabular-nums max-lg:row-span-3 max-lg:p-0">{row}</td>
                    <th scope="row" className="py-3.5 pr-4 font-semibold max-lg:p-0">{name}</th>
                    <td className="py-3.5 pr-4 break-all max-lg:p-0">{email || <span className="text-muted">(blank)</span>}</td>
                    <td className="py-3.5 pr-5 max-lg:px-0 max-lg:pt-2 max-lg:pb-0">
                      {ok ? (
                        <span className="flex items-center gap-2 text-ok">
                          <Icon name="check" /> {verdict}
                        </span>
                      ) : (
                        <span className="marked break-words">{verdict}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="undo" className="bg-ink text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-x-16 gap-y-10 px-4 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
            <div>
              <h2 id="undo" className="font-display text-4xl leading-tight font-bold tracking-tight sm:text-5xl">
                Five minutes to take it back
              </h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/85">
                You notice the wrong date a second after you press Send. So Patchmade waits. Undo it and nobody gets
                anything. If it has already started, you can stop the rest.
              </p>
            </div>
            <div className="rounded-xl bg-white p-6 text-ink sm:p-8">
              <p className="text-muted">Spring planting day, to Garden members</p>
              <p className="mt-2 font-display text-[clamp(3.5rem,9vw,6rem)] leading-none font-bold tracking-tight tabular-nums">
                4:32
              </p>
              <p className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                <span className="text-lg">until it goes to 7 people</span>
                {/* Part of the picture, so it isn't a real control. */}
                <span className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 font-bold text-white">
                  <Icon name="undo" /> Undo
                </span>
              </p>
            </div>
          </div>
        </section>

        <section id="ready" aria-labelledby="ready-title" className="mx-auto max-w-7xl scroll-mt-6 px-4 py-20 sm:px-8 lg:py-28">
          <h2 id="ready-title" className="font-display text-4xl leading-tight font-bold tracking-tight sm:text-5xl">
            What&apos;s ready, and what isn&apos;t
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            {DEMO_OPEN
              ? "Everything on the left works in the demo, with made-up contacts."
              : "Everything on the left is built, and we're testing it now. The demo will open here when it passes."}
          </p>
          <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-2">
            {(
              [
                [DEMO_OPEN ? "Works in the demo" : "Built and being tested", built, "check", "text-ok"],
                ["Planned", planned, "arrow", "text-muted"],
              ] as const
            ).map(([title, items, icon, color]) => (
              <div key={title}>
                <h3 className="border-b-2 border-ink pb-3 text-xl font-bold">{title}</h3>
                <ul className="divide-y divide-line">
                  {items.map(([name, detail]) => (
                    <li key={name} className="flex gap-3 py-4">
                      <Icon name={icon} className={`mt-0.5 size-6 ${color}`} />
                      <p>
                        <strong className="block">{name}</strong>
                        <span className="text-muted">{detail}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="questions" aria-labelledby="questions-title" className="scroll-mt-6 bg-wash">
          <div className="mx-auto grid max-w-7xl gap-x-16 gap-y-8 px-4 py-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-28">
            <h2 id="questions-title" className="font-display text-4xl leading-tight font-bold tracking-tight sm:text-5xl">
              Questions
            </h2>
            <dl className="divide-y divide-line border-y border-line">
              {questions.map(([question, answer]) => (
                <div key={question} className="py-6">
                  <dt className="text-xl font-bold">{question}</dt>
                  <dd className="mt-2 max-w-[65ch] leading-relaxed text-muted">{answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
