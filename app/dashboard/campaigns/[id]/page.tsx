import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LocalTime } from "@/components/local-time";
import { getCampaigns, getRecipients, STATUS, type Campaign } from "@/lib/campaigns";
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

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, workspace } = await requireWorkspace();
  const { id } = await params;
  const campaign = (await getCampaigns(supabase, workspace.id)).find((c) => c.id === id);
  if (!campaign) notFound();
  const { status, recipients, queued } = campaign;
  const started = status === "sending" || status === "sent" || status === "stopped";
  const people = started ? await getRecipients(supabase, workspace.id, id) : [];
  const tip = advice(campaign);

  return (
    <div className="max-w-2xl">
      <Link href="/dashboard/campaigns" className="mb-4 inline-block py-1 text-sm text-accent-ink underline">
        Back to campaigns
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight break-words">{campaign.subject}</h1>
      <p className="mt-1 text-sm break-words text-muted">
        {campaign.template_name}, to {campaign.list_name}
      </p>
      <p role="status" className="mt-4">
        <strong>{STATUS[status]}</strong>{" "}
        <span className="text-muted">
          <LocalTime iso={campaign.finished_at ?? campaign.send_at} />
        </span>
      </p>

      {(status === "scheduled" || status === "sending") && (
        <CampaignProgress id={id} status={status} sendAt={campaign.send_at} canEdit={workspace.role !== "viewer"} />
      )}
      {status === "cancelled" && <p className="mt-4">You cancelled this before anything was sent.</p>}

      {started && (
        <section aria-labelledby="report" className="mt-10">
          <h2 id="report" className="text-lg font-semibold">
            What happened
          </h2>
          <p className="mt-1 text-sm text-muted">
            {(recipients - queued).toLocaleString("en-US")} of {recipients.toLocaleString("en-US")}{" "}
            {recipients === 1 ? "person" : "people"} handled. These results are simulated. No email was sent.
          </p>
          <dl className="mt-4 divide-y divide-line border-y border-line">
            {reportRows(campaign).map(([label, count, meaning]) => (
              <div key={label} className="grid grid-cols-[1fr_auto] gap-x-6 py-3">
                <dt className="font-semibold">{label}</dt>
                <dd className="text-right font-semibold tabular-nums">{count.toLocaleString("en-US")}</dd>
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
          {tip && <p className="mt-4 border-l-2 border-accent pl-4 text-sm">{tip}</p>}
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
  );
}
