import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LocalTime } from "@/components/local-time";
import { getCampaigns, STATUS, type Campaign } from "@/lib/campaigns";
import { requireWorkspace } from "@/lib/workspace";
import { CampaignProgress } from "./campaign-progress";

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

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, workspace } = await requireWorkspace();
  const { id } = await params;
  const campaign = (await getCampaigns(supabase, workspace.id)).find((c) => c.id === id);
  if (!campaign) notFound();
  const { status, recipients, queued } = campaign;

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

      {(status === "sending" || status === "sent" || status === "stopped") && (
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
        </section>
      )}
    </div>
  );
}
