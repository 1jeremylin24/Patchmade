import { z } from "zod";
import type { Supabase } from "@/lib/workspace";

const campaignSchema = z.object({
  id: z.uuid(),
  status: z.enum(["scheduled", "sending", "sent", "cancelled", "stopped"]),
  send_at: z.string(),
  finished_at: z.string().nullable(),
  template_name: z.string(),
  list_name: z.string(),
  subject: z.string(),
  recipients: z.number(),
  queued: z.number(),
  delivered: z.number(),
  bounced: z.number(),
  complained: z.number(),
  skipped: z.number(),
});
export type Campaign = z.infer<typeof campaignSchema>;

export const STATUS: Record<Campaign["status"], string> = {
  scheduled: "Waiting to send",
  sending: "Sending",
  sent: "Sent",
  cancelled: "Cancelled",
  stopped: "Stopped partway",
};

// A workspace holds 50 campaigns at most, so one request always returns them all.
export async function getCampaigns(supabase: Supabase, org: string): Promise<Campaign[]> {
  const { data, error } = await supabase.rpc("list_campaigns", { p_org: org });
  if (error) throw new Error("We couldn't load your campaigns. Please try again.");
  return z.array(campaignSchema).parse(data);
}
