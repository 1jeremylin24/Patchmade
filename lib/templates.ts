import { z } from "zod";
import { templateSchema, type Template } from "@/lib/template-schema";
import type { Supabase } from "@/lib/workspace";

const summarySchema = z.object({ id: z.uuid(), name: z.string(), subject: z.string() });
export type TemplateSummary = z.infer<typeof summarySchema>;

export async function getTemplates(supabase: Supabase, org: string): Promise<TemplateSummary[]> {
  const { data, error } = await supabase.rpc("list_templates", { p_org: org });
  if (error) throw new Error("We couldn't load your templates. Please try again.");
  return z.array(summarySchema).parse(data);
}

export async function getTemplate(supabase: Supabase, org: string, id: string): Promise<Template | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const { data, error } = await supabase.rpc("get_template", { p_org: org, p_id: id });
  if (error) throw new Error("We couldn't load this template. Please try again.");
  return z.array(templateSchema).parse(data)[0] ?? null;
}
