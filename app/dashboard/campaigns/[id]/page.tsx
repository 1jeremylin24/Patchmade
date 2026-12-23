import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { buttonStyles } from "@/components/button";
import { LocalTime } from "@/components/local-time";
import { EmailPreview } from "@/components/email-preview";
import { FeedbackPrompt } from "@/components/feedback-link";
import { StatusChip } from "@/components/status-chip";
import { plainSubject, renderEmail } from "@/lib/email";
import { getLists } from "@/lib/contacts";
import { getTemplates } from "@/lib/templates";
import type { Supabase } from "@/lib/workspace";
import { getCampaignContent, getCampaigns, getRecipients, type Campaign } from "@/lib/campaigns";
import { requireWorkspace } from "@/lib/workspace";
import { CampaignProgress } from "./campaign-progress";
import { Recipients } from "./recipients";

export const metadata: Metadata = { title: "Campaign" };

type Row = [label: string, count: number, meaning: string];

function reportRows(c: Campaign): Row[] {
  const rows: Row[] = [
    ["Delivered", c.delivered, "Accepted by their email provider. We can't tell whether they read it, so we don't guess."],
    ["Bounced", c.bounced, "The address didn't work. We won't email it again."],
    ["Marked as spam", c.complained, "We won't email them again. If this keeps happening, check how people joined this list."],
    ["Skipped", c.skipped, "Not sent, because they unsubscribed first or you stopped the campaign."],
    ["Still waiting", c.queued, "Not handled yet."],
  ];
  return rows.filter(([label, count]) => count > 0 || label === "Delivered");
}

/** One plain suggestion, or nothing when all is well. Very small numbers don't mean much, so they're ignored. */
function advice(c: Campaign): string | null {
  const handled = c.delivered + c.bounced + c.complained;
  if (handled < 50) return null;
  if (c.complained / handled > 0.003) {
    return "More than 3 in 1,000 people marked this as spam, which is Gmail's limit. Before you send again, make sure everyone on this list asked to hear from you.";
  }
  if (c.bounced / handled > 0.04) {
    return "A lot of these addresses don't work, which can mean the list is old. We've taken them off, so your next campaign should do better.";
  }
  return null;
}

/**
 * Where "send it again" goes. A campaign keeps copies of its template and list, not their ids, so we
 * match by name and only fill in a choice when exactly one thing has that name. Null for viewers.
 * Never throws: this is a shortcut, and must not take the report down with it.
 */
async function sendAgainHref(
  supabase: Supabase,
  workspace: { id: string; role: string },
  campaign: Campaign,
): Promise<string | null> {
  if (workspace.role === "viewer") return null;
  const params = new URLSearchParams();
  try {
    const [templates, lists] = await Promise.all([getTemplates(supabase, workspace.id), getLists(supabase, workspace.id)]);
    const template = templates.filter((t) => t.name === campaign.template_name);
    const list = lists.filter((l) => l.name === campaign.list_name);
    if (template.length === 1) params.set("template", template[0]!.id);
    if (list.length === 1) params.set("list", list[0]!.id);
  } catch {
    // Fall through to the plain form.
  }
  const query = params.toString();
  return `/dashboard/campaigns/new${query && `?${query}`}`;
}

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, workspace } = await requireWorkspace();
  const { id } = await params;
  const campaign = (await getCampaigns(supabase, workspace.id)).find((c) => c.id === id);
  if (!campaign) notFound();
  const { status, recipients, queued } = campaign;
  const started = status === "sending" || status === "sent" || status === "stopped";
  const [people, content, again] = await Promise.all([
    getRecipients(supabase, workspace.id, id),
    getCampaignContent(supabase, workspace.id, id),
    sendAgainHref(supabase, workspace, campaign),
  ]);
  // Shown as a real person on the list would get it. Someone with a name, if there is anyone.
  const reader = people.find((person) => person.first_name) ?? people[0];
  const email =
    content && reader
      ? renderEmail(
          { name: campaign.template_name, ...content },
          { name: content.sender_name, postal_address: content.postal_address },
          reader,
          "https://patchmade.app/unsubscribe/example",
        )
      : null;
  const tip = advice(campaign);

  return (
    <div className="grid grid-cols-1 items-start gap-x-12 gap-y-12 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="min-w-0 max-w-2xl">
        <BackLink href="/dashboard/campaigns">Back to campaigns</BackLink>
        {/* Cut short, so a long subject can't push Undo off a phone screen. The whole subject is beside the email. */}
        <h1 className="line-clamp-2 font-display text-[min(2.25rem,12.5vw)] leading-tight font-bold tracking-tight break-words">
          {plainSubject(campaign.subject)}
        </h1>
        <p className="mt-1 text-sm break-words text-muted">
          {campaign.template_name}, to {campaign.list_name}
        </p>
        <p role="status" className="mt-4 flex flex-wrap items-center gap-3">
          <StatusChip status={status} />
          <span className="text-muted">
            <LocalTime iso={campaign.finished_at ?? campaign.send_at} />
          </span>
        </p>

        {(status === "scheduled" || status === "sending") && (
          <CampaignProgress
            id={id}
            status={status}
            sendAt={campaign.send_at}
            canEdit={workspace.role !== "viewer"}
            canSkip={workspace.is_demo}
          />
        )}
        {status === "scheduled" && workspace.is_demo && <FeedbackPrompt className="mt-6" />}
        {status === "cancelled" && (
          <section aria-labelledby="undone" className="swap-in mt-6 rounded-xl bg-accent-soft p-6 sm:p-8">
            <h2 id="undone" className="font-display text-[min(2.25rem,12.5vw)] leading-tight font-bold tracking-tight sm:text-5xl">
              Taken back
            </h2>
            <p className="mt-2 text-lg">
              You cancelled this before anything was sent. Nobody got it, and nobody knows.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={again ?? "/dashboard/campaigns/new"} className={buttonStyles.primary}>
                Start it again
              </Link>
              <Link href="/dashboard/templates" className={buttonStyles.secondary}>
                Fix the template
              </Link>
            </div>
            {workspace.is_demo && <FeedbackPrompt className="mt-6 border-t border-ink/20 pt-4" />}
          </section>
        )}

        {started && (
          <section aria-labelledby="report" className="mt-10">
            <h2 id="report" className="text-2xl font-bold">
              What happened
            </h2>
            <p className="mt-1 text-sm text-muted">
              {(recipients - queued).toLocaleString("en-US")} of {recipients.toLocaleString("en-US")}{" "}
              {recipients === 1 ? "person" : "people"} handled. These results are simulated. No email was sent.
            </p>
            {/* The table below says the same thing in words and numbers. */}
            <div aria-hidden="true" className="mt-5 flex h-5 gap-0.5 overflow-hidden rounded-full bg-line">
              {(
                [
                  [campaign.delivered, "bg-ok"],
                  [campaign.bounced + campaign.complained, "bg-bad"],
                  [campaign.skipped, "bg-ink/40"],
                ] as const
              ).map(([count, color]) => count > 0 && <span key={color} className={color} style={{ flexGrow: count }} />)}
              {queued > 0 && <span style={{ flexGrow: queued }} />}
            </div>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {reportRows(campaign).map(([label, count, meaning]) => (
                <div key={label} className="grid grid-cols-[1fr_auto] gap-x-6 py-3">
                  <dt className="text-lg font-bold">{label}</dt>
                  <dd className="text-right font-display text-2xl font-bold tabular-nums">{count.toLocaleString("en-US")}</dd>
                  <dd className="col-span-2 text-sm text-muted">{meaning}</dd>
                </div>
              ))}
            </dl>
            {campaign.unsubscribed > 0 && (
              <p className="mt-4 text-sm">
                {campaign.unsubscribed} {campaign.unsubscribed === 1 ? "person" : "people"} unsubscribed. They won&apos;t
                get another campaign from you.
              </p>
            )}
            {tip && <p className="mt-4 rounded-lg bg-wash p-5">{tip}</p>}
            {workspace.is_demo && <FeedbackPrompt className="mt-5 rounded-lg bg-wash px-5 pt-4 pb-2" />}
            <p className="mt-5 flex flex-wrap items-center gap-x-6">
              {again && (
                <Link href={again} className="inline-block py-2 font-bold underline decoration-ink/30 hover:decoration-ink">
                  Send it again
                </Link>
              )}
              <a
                href={`/dashboard/campaigns/${campaign.id}/report`}
                className="inline-block py-2 font-bold underline decoration-ink/30 hover:decoration-ink"
              >
                Download this report (CSV)
              </a>
            </p>
          </section>
        )}
        {started && (
          <Recipients
            campaign={campaign}
            recipients={people}
            canPretend={workspace.is_demo && workspace.role !== "viewer" && status !== "sending"}
          />
        )}
      </div>

      {email && reader && (
        <section aria-labelledby="email" className={`min-w-0 max-w-2xl xl:sticky xl:top-6 ${started ? "" : "max-xl:-mt-4"}`}>
          <h2 id="email" className="text-2xl font-bold">
            {status === "scheduled" ? "Read it once more" : "The email"}
          </h2>
          <p className="mt-1 mb-4 break-words text-muted">
            {status === "scheduled" && "There's still time to take it back. "}
            How it looks for {reader.first_name || reader.email}, with the subject{" "}
            <strong className="text-ink">{email.subject}</strong>
          </p>
          <EmailPreview html={email.html} title="The email in this campaign" />
        </section>
      )}
    </div>
  );
}
