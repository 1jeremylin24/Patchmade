import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/button";
import { LocalTime } from "@/components/local-time";
import { PageHeader } from "@/components/page-header";
import { getCampaigns, STATUS } from "@/lib/campaigns";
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
        <p className="border-y border-line py-6 text-muted">
          No campaigns yet. Start one, and we&apos;ll check it with you before anything goes out.
        </p>
      ) : (
        <ul aria-label="Campaigns" className="divide-y divide-line border-y border-line">
          {campaigns.map((c) => (
            <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
              <div className="min-w-0 flex-1 basis-64">
                <Link
                  href={`/dashboard/campaigns/${c.id}`}
                  className="inline-block py-1 font-semibold break-words underline underline-offset-4"
                >
                  {c.subject}
                </Link>
                <p className="text-sm break-words text-muted">
                  To {c.list_name}, {c.recipients.toLocaleString("en-US")} {c.recipients === 1 ? "person" : "people"}
                </p>
              </div>
              <p className="text-sm">
                <span className="font-semibold">{STATUS[c.status]}</span>
                <span className="block text-muted">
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
