import { z } from "zod";
import { allRecipients, getCampaigns } from "@/lib/campaigns";
import { toCsv } from "@/lib/contact-import";
import { requireWorkspace } from "@/lib/workspace";

const OUTCOME = {
  queued: "Not handled yet",
  delivered: "Delivered",
  bounced: "Bounced",
  complained: "Marked as spam",
  skipped: "Skipped (on the do-not-email list)",
} as const;

// Downloads what happened to every person in one campaign.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  const { supabase, workspace } = await requireWorkspace();
  const campaign = (await getCampaigns(supabase, workspace.id)).find((c) => c.id === id);
  if (!campaign) return new Response("Not found", { status: 404 });

  const rows = await allRecipients(supabase, workspace.id, id);
  const csv = toCsv(
    ["Email", "First name", "Last name", "What happened", "When", "Unsubscribed"],
    rows.map((r) => [
      r.email,
      r.first_name,
      r.last_name,
      OUTCOME[r.status],
      r.processed_at ?? "",
      r.unsubscribed_at ? r.unsubscribed_at.slice(0, 10) : "",
    ]),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="patchmade-campaign-${id.slice(0, 8)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
