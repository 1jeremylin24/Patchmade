"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { TRY_AGAIN, type Result } from "@/lib/result";
import { templateSchema, type Template } from "@/lib/template-schema";
import { requireWorkspace } from "@/lib/workspace";

/** Saves a new template when id is null. Returns the template's id. */
export async function saveTemplate(id: string | null, template: Template): Promise<Result<string>> {
  const parsedId = z.uuid().nullable().safeParse(id);
  const parsed = templateSchema.safeParse(template);
  if (!parsedId.success) return { ok: false, error: TRY_AGAIN };
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? TRY_AGAIN };
  const { supabase, workspace } = await requireWorkspace();
  const { data, error } = await supabase.rpc("save_template", {
    p_org: workspace.id,
    p_id: parsedId.data,
    p_name: parsed.data.name,
    p_subject: parsed.data.subject,
    p_preheader: parsed.data.preheader,
    p_blocks: parsed.data.blocks,
  });
  if (error) {
    if (error.code === "P0001") return { ok: false, error: `${error.message}.` }; // our own wording
    if (error.code === "23514") return { ok: false, error: "This template is too long to save. Shorten it and try again." };
    return { ok: false, error: TRY_AGAIN };
  }
  revalidatePath("/dashboard/templates");
  return { ok: true, data: z.uuid().parse(data) };
}

export async function deleteTemplate(id: string): Promise<Result<null>> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: TRY_AGAIN };
  const { supabase } = await requireWorkspace();
  const { data, error } = await supabase.rpc("delete_template", { p_id: id });
  if (error) return { ok: false, error: TRY_AGAIN };
  revalidatePath("/dashboard/templates");
  if (data !== true) return { ok: false, error: "That template no longer exists, or you can't change it." };
  return { ok: true, data: null };
}
