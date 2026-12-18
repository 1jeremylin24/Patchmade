import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/button";
import { LocalTime } from "@/components/local-time";
import { PageHeader } from "@/components/page-header";
import { StatusChip } from "@/components/status-chip";
import { plainSubject } from "@/lib/email";
import { getCampaigns } from "@/lib/campaigns";
import { requireWorkspace } from "@/lib/workspace";

export const metadata: Metadata = { title: "Campaigns" };

export default async function CampaignsPage() {
  const { supabase, workspace } = await requireWorkspace();
  const campaigns = await getCampaigns(supabase, workspace.id);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <PageHeader title="Campaigns" description="Send a template to a list, and see what happened." />
        {workspace.role !== "viewer" && (
          <Link href="/dashboard/campaigns/new" className={`${buttonStyles.primary} mb-8`}>
            New campaign
          </Link>
        )}
      </div>
      {campaigns.length === 0 ? (
        <div className="rounded-xl bg-wash px-6 py-14 text-center">
          <h2 className="text-xl font-bold">No campaigns yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-muted">
            Start one, and we&apos;ll check it with you before anything goes out.
          </p>
        </div>
      ) : (
        <ul aria-label="Campaigns" className="divide-y divide-line border-y border-line">
          {campaigns.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
              <div className="min-w-0 flex-1 basis-64">
                <Link
                  href={`/dashboard/campaigns/${c.id}`}
                  className="inline-block py-1 text-lg font-bold wrap-anywhere underline decoration-ink/30 hover:decoration-ink"
                >
                  {plainSubject(c.subject)}
                </Link>
                <p className="text-sm break-words text-muted">
                  To {c.list_name}, {c.recipients.toLocaleString("en-US")} {c.recipients === 1 ? "person" : "people"}
                </p>
              </div>
              <p className="text-sm">
                <StatusChip status={c.status} />
                <span className="mt-1 block text-muted">
                  <LocalTime iso={c.finished_at ?? c.send_at} />
                </span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
