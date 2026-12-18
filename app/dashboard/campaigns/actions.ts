"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { checkTemplate, type Issue } from "@/lib/email";
import { TRY_AGAIN, type Result } from "@/lib/result";
import { getTemplate } from "@/lib/templates";
import { requireWorkspace } from "@/lib/workspace";

const audienceSchema = z.object({
  recipients: z.number(),
  blocked: z.number(),
  emailed_recently: z.number(),
  nameless: z.number(),
});
export type CampaignCheck = { subject: string; issues: Issue[]; audience: z.infer<typeof audienceSchema> };

/** Everything worth knowing before sending. Changes nothing. */
export async function checkCampaign(templateId: string, listId: string): Promise<Result<CampaignCheck>> {
  if (!z.uuid().safeParse(listId).success) return { ok: false, error: "Choose a list." };
  const { supabase, workspace } = await requireWorkspace();
  const template = await getTemplate(supabase, workspace.id, templateId);
  if (!template) return { ok: false, error: "That template no longer exists. Choose another one." };
  const { data, error } = await supabase.rpc("preview_audience", { p_org: workspace.id, p_list: listId });
  const audience = z.array(audienceSchema).safeParse(data).data?.[0];
  if (error || !audience) return { ok: false, error: "We couldn't check this campaign. Please try again." };
  return { ok: true, data: { subject: template.subject, issues: checkTemplate(template, workspace), audience } };
}

const campaignInput = z.object({
  requestKey: z.uuid(),
  template: z.uuid(),
  list: z.uuid(),
  sendAt: z.iso.datetime().nullable(),
});

/** Queues a campaign and opens its page. Only returns when something went wrong. */
export async function createCampaign(input: z.infer<typeof campaignInput>): Promise<{ error: string }> {
  const parsed = campaignInput.safeParse(input);
  if (!parsed.success) return { error: TRY_AGAIN };
  // Check again here: the template may have changed since the page showed its result.
  const check = await checkCampaign(parsed.data.template, parsed.data.list);
  if (!check.ok) return { error: check.error };
  if (check.data.issues.some((issue) => issue.level === "error")) {
    return { error: "The template has problems to fix first. Press Check again to see them." };
  }
  const { supabase, workspace } = await requireWorkspace();
  const { data, error } = await supabase.rpc("create_campaign", {
    p_org: workspace.id,
    p_request_key: parsed.data.requestKey,
    p_template: parsed.data.template,
    p_list: parsed.data.list,
    p_send_at: parsed.data.sendAt,
  });
  // P0001 marks messages we wrote ourselves in the migration, so they are safe to show.
  if (error) return { error: error.code === "P0001" ? `${error.message}.` : TRY_AGAIN };
  revalidatePath("/dashboard/campaigns");
  redirect(`/dashboard/campaigns/${z.uuid().parse(data)}`);
}

export async function stopCampaign(id: string): Promise<Result<null>> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: TRY_AGAIN };
  const { supabase } = await requireWorkspace();
  const { data, error } = await supabase.rpc("stop_campaign", { p_id: id });
  if (error) return { ok: false, error: "We couldn't stop this campaign. Please try again now." };
  revalidatePath("/dashboard/campaigns", "layout");
  if (data === null) return { ok: false, error: "It was too late to stop this campaign. It had already finished." };
  return { ok: true, data: null };
}

/** Demo only: sends now instead of after the wait. The database refuses it anywhere else. */
export async function skipWait(id: string): Promise<Result<null>> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: TRY_AGAIN };
  const { supabase } = await requireWorkspace();
  const { data, error } = await supabase.rpc("skip_wait", { p_campaign: id });
  // Also where we end up if 0007_skip_wait.sql hasn't been run yet. The campaign still sends on time.
  if (error) return { ok: false, error: "We couldn't skip the wait. It will still send by itself." };
  revalidatePath("/dashboard/campaigns", "layout");
  if (data !== true) return { ok: false, error: "This campaign isn't waiting any more." };
  return { ok: true, data: null };
}

const pretendInput = z.object({ campaign: z.uuid(), email: z.string().max(254), result: z.enum(["bounced", "complained"]) });

/** Demo only: shows what a bounce or a spam complaint does. The database refuses it anywhere else. */
export async function pretendResult(input: z.infer<typeof pretendInput>): Promise<Result<null>> {
  const parsed = pretendInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: TRY_AGAIN };
  const { supabase } = await requireWorkspace();
  const { data, error } = await supabase.rpc("pretend_result", {
    p_campaign: parsed.data.campaign,
    p_email: parsed.data.email,
    p_result: parsed.data.result,
  });
  if (error || data !== true) return { ok: false, error: TRY_AGAIN };
  revalidatePath("/dashboard/campaigns", "layout");
  return { ok: true, data: null };
}
