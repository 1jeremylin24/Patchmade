import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/button";
import { GlowLayer } from "@/components/glow-layer";
import { Icon } from "@/components/icons";
import { PatchField } from "@/components/patch-field";
import { getCampaigns, STATUS } from "@/lib/campaigns";
import { getLists, searchContacts } from "@/lib/contacts";
import { plainSubject } from "@/lib/email";
import { getTemplates } from "@/lib/templates";
import { requireWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Start" };

const SAMPLE_CONTACTS = 8; // what create_demo_workspace puts in every new workspace

type Step = { title: string; detail: string; done: boolean; href: string; action: string };

/** Where to go next. It reads what's in the workspace, so it's always right, even in a second tab. */
export default async function StartPage() {
  const { supabase, workspace } = await requireWorkspace();
  const [lists, [anyContact], templates, campaigns] = await Promise.all([
    getLists(supabase, workspace.id),
    searchContacts(supabase, workspace.id, { search: "", list: null, limit: 1, offset: 0 }), // for its total
    getTemplates(supabase, workspace.id),
    getCampaigns(supabase, workspace.id),
  ]);
  const finished = campaigns.find((c) => c.status === "sent" || c.status === "stopped");

  const steps: Step[] = [
    {
      title: "Get your workspace",
      detail: `${workspace.name} is ready, with made-up contacts to practice on.`,
      done: true,
      href: "/dashboard/contacts",
      action: "See the contacts",
    },
    {
      title: "Import a messy list",
      detail: "Use our sample file and watch every problem get explained.",
      done: lists.length > 1 || (anyContact?.total ?? 0) > SAMPLE_CONTACTS, // into a new list, or the one that was there
      href: "/dashboard/contacts/import",
      action: "Import contacts",
    },
    {
      title: "Write an email",
      detail: "Start from a newsletter, an event or a short reminder.",
      done: templates.length > 0,
      href: "/dashboard/templates",
      action: "Choose a starter",
    },
    {
      title: "Send it, or take it back",
      detail: "See who gets it and who doesn't. Then you have five minutes to undo it.",
      done: campaigns.length > 0,
      href: "/dashboard/campaigns/new",
      action: "Check a campaign",
    },
    {
      title: "See what happened",
      detail: "Delivered, bounced, unsubscribed. No guesses about who read it.",
      done: finished !== undefined,
      href: finished ? `/dashboard/campaigns/${finished.id}` : "/dashboard/campaigns",
      action: "Open the report",
    },
  ];
  const done = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done);
  const latest = campaigns[0];

  return (
    <>
      <section className="relative isolate overflow-hidden rounded-xl bg-ink p-6 text-white sm:p-10">
        <div className="hero-field absolute inset-0 -z-10">
          <PatchField calm />
        </div>
        <GlowLayer />
        <h1 className="relative max-w-2xl font-display text-[min(2.25rem,12.5vw)] leading-[1.05] font-bold tracking-tight sm:text-6xl">
          {next ? (done === 1 ? "Send your first campaign" : "Keep going") : "That's the whole thing"}
        </h1>
        <p className="relative mt-3 max-w-xl text-lg leading-relaxed text-white/85">
          {next
            ? `Next: ${next.title.toLowerCase()}. ${next.detail}`
            : "You imported a list, wrote an email, sent it and read the report. Try breaking something now."}
        </p>
        <div className="relative mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link href={next?.href ?? "/dashboard/contacts/import"} className={buttonStyles.primary}>
            {next?.action ?? "Import another list"}
          </Link>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
            <span aria-hidden="true" className="flex flex-wrap gap-1.5">
              {steps.map((step, i) => (
                <span
                  key={step.title}
                  style={{ "--i": i } as React.CSSProperties}
                  className={`pill h-3 w-7 rounded-full border-2 ${step.done ? "border-patched bg-patched" : "border-white/60"}`}
                />
              ))}
            </span>
            {done} of {steps.length} done
          </p>
        </div>
      </section>

      <h2 className="sr-only">Steps</h2>
      <ol className="mt-6 divide-y divide-line">
        {steps.map((step, i) => {
          const isNext = step === next;
          return (
            <li key={step.title} className="flex items-center gap-4 py-4 sm:gap-6">
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-full font-display text-xl font-bold ${
                  step.done ? "bg-ink text-white" : isNext ? "bg-accent" : "border-2 border-ink/35 text-muted"
                }`}
              >
                {step.done ? <Icon name="check" className="size-6" /> : <span aria-hidden="true">{i + 1}</span>}
                {step.done && <span className="sr-only">Done:</span>}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold break-words">{step.title}</h3>
                <p className="break-words text-muted">{step.detail}</p>
              </div>
              <Link href={step.href} className={`${buttonStyles.quiet} shrink-0 max-sm:hidden`}>
                {step.action}
              </Link>
              <Link href={step.href} aria-label={step.action} className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-wash sm:hidden">
                <Icon name="arrow" className="size-6" />
              </Link>
            </li>
          );
        })}
      </ol>

      {latest && (
        <p className="mt-6 rounded-lg bg-wash p-5 break-words">
          <strong>Latest campaign:</strong>{" "}
          <Link href={`/dashboard/campaigns/${latest.id}`} className="font-semibold text-accent-ink underline">
            {plainSubject(latest.subject)}
          </Link>
          , {STATUS[latest.status].toLowerCase()}
        </p>
      )}
    </>
  );
}
