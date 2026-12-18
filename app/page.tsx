import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/button";
import { Icon } from "@/components/icons";
import { ApologyTicker } from "@/components/apology-ticker";
import { GlowLayer } from "@/components/glow-layer";
import { HomeStory, type StoryRow } from "@/components/home-story";
import { Magnetic } from "@/components/magnetic";
import { MotionToggle } from "@/components/motion-toggle";
import { PatchField } from "@/components/patch-field";
import { ScrambleWord } from "@/components/scramble-word";
import { TiltCard } from "@/components/tilt-card";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";
import { guessColumns, parseCsv, reviewRows } from "@/lib/contact-import";
import { MESSY_CONTACTS } from "@/lib/sample-contacts";
import { DEMO_OPEN, SITE_URL } from "@/lib/site";
import { TryAnAddress } from "./home/try-an-address";
import { TryTheCheck } from "./home/try-the-check";
import { TryUndo } from "./home/try-undo";

export const metadata: Metadata = {
  description:
    "Check your contact list and email for mistakes before you send, then undo within five minutes. A class project for clubs. It can't send real email yet.",
  alternates: { canonical: "/" },
};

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

// The follow-up emails nobody wants to write.
const apologies = [
  "Sorry, wrong date",
  "Here's the actual link",
  "Please ignore my last email",
  "Correction to the correction",
  "Why you got that three times",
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

// Tells search engines what the page already says in words. Built from the visible questions, so it can't drift.
// The less-than sign is escaped so no answer can close the script tag early.
function structuredData(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: "Patchmade", url: SITE_URL },
      {
        "@type": "FAQPage",
        mainEntity: questions.map(([name, text]) => ({
          "@type": "Question",
          name,
          acceptedAnswer: { "@type": "Answer", text },
        })),
      },
    ],
  }).replace(/</g, "\\u003c");
}

// The same real check, shaped for the story. Fixable rows end up emailed; the rest are left off.
function storyRows(): StoryRow[] {
  const csv = parseCsv(MESSY_CONTACTS);
  const columns = guessColumns(csv);
  const { problems } = reviewRows(csv.rows, columns, { demo: true });
  return csv.rows.slice(0, 6).map(({ row, cells }) => {
    const email = cells[columns.email] ?? "";
    const found = problems.find((p) => p.row === row);
    const unsubscribed = email === "ivan.petrov@example.com";
    const problem = unsubscribed
      ? "Unsubscribed before"
      : found
        ? found.suggestion
          ? "Looks mistyped"
          : found.message.replace(/\.$/, "")
        : "";
    const end = !unsubscribed && (!found || found.suggestion) ? "go" : "skip";
    return { row, name: cells[0] ?? "", email, problem, end, suggestion: found?.suggestion };
  });
}

export default function HomePage() {
  const main = DEMO_OPEN ? { href: "/demo", label: "Try the demo" } : { href: "#try", label: "Fix this email" };
  const title = "settle-on-scroll font-display text-[min(2.25rem,12.5vw)] leading-[1.05] font-bold tracking-tight sm:text-6xl";

  return (
    <>
      <header className="site-header sticky top-0 z-30 border-b border-white/10 bg-ink text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-8">
          <Logo />
          <nav aria-label="Site" className="flex items-center gap-x-7 whitespace-nowrap text-base font-semibold">
            <a href="#list" className="hidden py-2 hover:underline md:block">
              Check a list
            </a>
            <a href="#undo" className="hidden py-2 hover:underline md:block">
              Undo a send
            </a>
            <a href="#questions" className="hidden py-2 hover:underline sm:block">
              Questions
            </a>
            <Link href={main.href} className={buttonStyles.primary}>
              {main.label}
            </Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData() }} />
        <section className="relative isolate overflow-hidden bg-ink text-white">
          <div className="hero-field absolute inset-0 -z-10">
            <PatchField />
          </div>
          <GlowLayer />
          <div className="relative mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-8 sm:pt-16 lg:pb-24">
            <p className="rise inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold">
              <span className="live-dot relative size-2.5 rounded-full bg-patched" aria-hidden="true" />
              {DEMO_OPEN ? "The demo is open" : "The demo opens soon"}
            </p>
            <h1 className="rise-title mt-6 max-w-5xl font-display text-[clamp(2.75rem,9.4vw,8.25rem)] leading-[0.92] font-bold tracking-[-0.04em]">
              Email your club without the <ScrambleWord word="mistakes" className="text-accent" />
            </h1>
            <div className="rise mt-8 max-w-2xl" style={{ "--wait": "140ms" } as React.CSSProperties}>
              <p className="text-lg leading-relaxed text-white/85 sm:text-xl">
                There are three mistakes in the email below. Patchmade found them before anyone else could. Fix them,
                and click a name to see what that person gets.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
                <Magnetic>
                  <Link href={main.href} className={`group ${buttonStyles.primary} min-h-13 px-7 text-lg`}>
                    {main.label}
                    <Icon name="arrow" className="size-5 transition-transform duration-200 ease-out group-hover:translate-x-1" />
                  </Link>
                </Magnetic>
                <a
                  href="#story"
                  className="inline-flex min-h-13 items-center rounded-md border border-white/35 px-6 text-lg font-bold transition-colors duration-150 hover:bg-white hover:text-ink active:scale-[0.97]"
                >
                  See how it works
                </a>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-white/80">
                <span>{DEMO_OPEN ? "No account needed. It can't send email yet." : "In development. It can't send email yet."}</span>
                <MotionToggle />
              </div>
            </div>
            <div className="rise mt-12 sm:mt-16" style={{ "--wait": "300ms" } as React.CSSProperties}>
              <TiltCard>
                <TryTheCheck
                  next={
                    DEMO_OPEN && (
                      <Link href="/demo" className={buttonStyles.primary}>
                        Now try a whole list
                      </Link>
                    )
                  }
                />
              </TiltCard>
            </div>
          </div>
        </section>

        <ApologyTicker
          intro="Nobody remembers the email that went out right. Here are five you won't have to write:"
          lines={apologies}
        />

        <HomeStory rows={storyRows()} />

        <section id="list" aria-labelledby="list-title" className="scroll-mt-16 bg-wash">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 lg:py-28">
            <div className="grid grid-cols-1 items-center gap-x-16 gap-y-10 lg:grid-cols-2">
              <div>
                <h2 id="list-title" className={title}>
                  It reads your list like a careful friend
                </h2>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
                  Contact lists are messy. Patchmade tells you what&apos;s wrong in plain words and suggests a fix. It
                  never changes an address without asking, because a wrong guess would email a stranger.
                </p>
              </div>
              <div className="rounded-xl bg-white">
                <TryAnAddress />
              </div>
            </div>

            <h3 className="mt-16 text-2xl font-bold sm:mt-20">The same check on a whole spreadsheet</h3>
            <div className="relative mt-5 overflow-hidden rounded-xl border border-line bg-white">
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
                      <tr key={row} className="max-lg:grid max-lg:grid-cols-[2.5rem_minmax(0,1fr)] max-lg:px-4 max-lg:py-4">
                        <td className="py-3.5 pl-5 text-muted tabular-nums max-lg:row-span-3 max-lg:p-0">{row}</td>
                        <th scope="row" className="py-3.5 pr-4 font-semibold max-lg:p-0">{name}</th>
                        <td className="py-3.5 pr-4 break-all max-lg:p-0">{email || <span className="text-muted">(blank)</span>}</td>
                        <td className="py-3.5 pr-5 max-lg:px-0 max-lg:pt-2 max-lg:pb-0">
                          {ok ? (
                            <span className="flex items-center gap-2 text-ok">
                              <Icon name="check" /> {verdict}
                            </span>
                          ) : (
                            <span className="marked marked-on-scroll wrap-anywhere">{verdict}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
            </div>
          </div>
        </section>

        <section id="undo" aria-labelledby="undo-title" className="relative scroll-mt-16 overflow-hidden bg-ink text-white">
          <GlowLayer />
          <div className="mx-auto grid grid-cols-1 max-w-7xl items-center gap-x-16 gap-y-10 px-4 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
            <div>
              <h2 id="undo-title" className={title}>
                Five minutes to take it back
              </h2>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">
                You notice the wrong date a second after you press Send. So Patchmade waits. Undo it and nobody gets
                anything. If it has already started, you can stop the rest.
              </p>
            </div>
            <TryUndo />
          </div>
        </section>

        <section id="ready" aria-labelledby="ready-title" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-20 sm:px-8 lg:py-28">
          <h2 id="ready-title" className={title}>
            What&apos;s ready, and what isn&apos;t
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            {DEMO_OPEN
              ? "You can try the first five in the demo today, with made-up contacts. The rest is still a plan."
              : "The first five are built, and we're testing them now. The demo will open here when they pass."}
          </p>
          <div className="mt-10 grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-2">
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
                    <li key={name} className={`flex gap-3 py-4 ${icon === "check" ? "tick-row" : ""}`}>
                      <Icon name={icon} className={`mt-0.5 size-6 ${color} ${icon === "check" ? "tick-on-scroll" : ""}`} />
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

        <section id="questions" aria-labelledby="questions-title" className="scroll-mt-16 bg-wash">
          <div className="mx-auto grid grid-cols-1 max-w-7xl gap-x-16 gap-y-8 px-4 py-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-28">
            <h2 id="questions-title" className={title}>
              Fair questions
            </h2>
            <div className="faq divide-y divide-line border-y border-line">
              {questions.map(([question, answer], i) => (
                // The first one is open, because it's the one thing nobody should miss.
                <details key={question} open={i === 0} className="group">
                  <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-5 text-xl font-bold hover:underline">
                    {question}
                    <Icon name="plus" className="size-6 transition-transform duration-200 group-open:rotate-45" />
                  </summary>
                  <p className="max-w-[65ch] pb-6 leading-relaxed text-muted">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="start-title" className="relative isolate overflow-hidden bg-ink text-white">
          <div className="hero-field absolute inset-0 -z-10">
            <PatchField calm />
          </div>
          <GlowLayer />
          <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-8 lg:py-36">
            <h2 id="start-title" className="settle-on-scroll max-w-5xl font-display text-[clamp(2.75rem,8.4vw,7.5rem)] leading-[0.94] font-bold tracking-[-0.04em]">
              {DEMO_OPEN ? (
                <>
                  Make your next <ScrambleWord word="mistake" when="view" className="text-accent" /> here
                </>
              ) : (
                "The demo opens here soon"
              )}
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85 sm:text-xl">
              {DEMO_OPEN
                ? "You get a made-up garden club with made-up contacts. Import a messy list, write to everyone, send it, then take it back. No email goes out."
                : "Until then, you can fix the example email at the top of this page."}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Magnetic>
                <Link href={main.href} className={`group ${buttonStyles.primary} min-h-14 px-8 text-xl`}>
                  {main.label}
                  <Icon name="arrow" className="size-6 transition-transform duration-200 ease-out group-hover:translate-x-1" />
                </Link>
              </Magnetic>
              {DEMO_OPEN && <span className="text-white/80">No account, no email address, no card. Deleted after 24 hours.</span>}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
