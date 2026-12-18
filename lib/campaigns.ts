import { z } from "zod";
import { MAX_ROWS_PER_REQUEST } from "@/lib/contacts";
import { templateSchema } from "@/lib/template-schema";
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
  unsubscribed: z.number(),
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

const contentSchema = templateSchema
  .pick({ subject: true, preheader: true, blocks: true })
  .extend({ sender_name: z.string(), postal_address: z.string() });

/**
 * The email exactly as it was approved. Editing the template later doesn't change it.
 * Null when it can't be loaded: it's a preview, and must never take the Undo button down with it.
 */
export async function getCampaignContent(
  supabase: Supabase,
  org: string,
  id: string,
): Promise<z.infer<typeof contentSchema> | null> {
  const { data, error } = await supabase
    .from("campaigns")
    .select("subject,preheader,blocks,sender_name,postal_address")
    .eq("org_id", org)
    .eq("id", id)
    .maybeSingle();
  if (error) console.error("Loading a campaign's email failed:", error.code);
  return contentSchema.safeParse(data).data ?? null;
}

const recipientSchema = z.object({
  email: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  status: z.enum(["queued", "delivered", "bounced", "complained", "skipped"]),
  unsubscribed: z.boolean(),
  token: z.uuid(),
});
export type Recipient = z.infer<typeof recipientSchema>;

/** The first 50 people, with anyone who bounced, complained or unsubscribed at the top. */
export async function getRecipients(supabase: Supabase, org: string, campaign: string): Promise<Recipient[]> {
  const { data, error } = await supabase.rpc("list_recipients", { p_org: org, p_campaign: campaign, p_limit: 50 });
  if (error) throw new Error("We couldn't load the people in this campaign. Please try again.");
  return z.array(recipientSchema).parse(data);
}

const exportRowSchema = z.object({
  email: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  status: recipientSchema.shape.status,
  processed_at: z.string().nullable(),
  unsubscribed_at: z.string().nullable(),
});
export type ExportRow = z.infer<typeof exportRowSchema>;

/**
 * Everyone in a campaign, for the report download. Reads the table in batches because the API drops
 * rows past 1,000. The secret unsubscribe token is never selected: it must not end up in a file.
 */
export async function allRecipients(supabase: Supabase, org: string, campaign: string): Promise<ExportRow[]> {
  const rows: ExportRow[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from("campaign_recipients")
      .select("email,first_name,last_name,status,processed_at,unsubscribed_at")
      .eq("org_id", org)
      .eq("campaign_id", campaign)
      .order("email")
      .range(rows.length, rows.length + MAX_ROWS_PER_REQUEST - 1);
    if (error) throw new Error("We couldn't load the people in this campaign. Please try again.");
    const batch = z.array(exportRowSchema).parse(data);
    rows.push(...batch);
    if (batch.length < MAX_ROWS_PER_REQUEST) return rows;
  }
}
