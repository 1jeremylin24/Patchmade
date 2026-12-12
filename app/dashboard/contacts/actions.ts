"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MAX_ROWS } from "@/lib/contact-import";
import { consentSourceSchema, MAX_ROWS_PER_REQUEST } from "@/lib/contacts";
import { requireWorkspace } from "@/lib/workspace";

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const TRY_AGAIN = "Something went wrong and nothing was saved. Please try again.";
const email = z.string().max(254);

const statusSchema = z.array(z.object({ email: z.string(), status: z.enum(["blocked", "existing"]) }));
export type ImportCheck = { blocked: string[]; existing: string[] };

/** Looks up which addresses are blocked or already saved, before anything is imported. */
export async function checkImport(emails: string[]): Promise<Result<ImportCheck>> {
  const input = z.array(email).max(MAX_ROWS).safeParse(emails);
  if (!input.success) return { ok: false, error: TRY_AGAIN };
  const { supabase, workspace } = await requireWorkspace();
  const found: z.infer<typeof statusSchema> = [];
  // Each address gives back one row at most, so a batch this size can't be cut short.
  for (let i = 0; i < input.data.length; i += MAX_ROWS_PER_REQUEST) {
    const batch = input.data.slice(i, i + MAX_ROWS_PER_REQUEST);
    const { data, error } = await supabase.rpc("check_import", { p_org: workspace.id, p_emails: batch });
    if (error) return { ok: false, error: "We couldn't compare this file with your contacts. Please try again." };
    found.push(...statusSchema.parse(data));
  }
  const withStatus = (status: string): string[] => found.filter((f) => f.status === status).map((f) => f.email);
  return { ok: true, data: { blocked: withStatus("blocked"), existing: withStatus("existing") } };
}

const importSchema = z.object({
  listName: z.string().trim().min(1, "Give the list a name.").max(100, "Use a list name of 100 characters or fewer."),
  consentSource: consentSourceSchema,
  consentNote: z.string().trim().max(300, "Keep the note to 300 characters or fewer."),
  contacts: z
    .array(z.object({ email, first_name: z.string().max(100), last_name: z.string().max(100) }))
    .min(1)
    .max(MAX_ROWS),
});
export type ImportInput = z.infer<typeof importSchema>;

const importResultSchema = z.array(
  z.object({ saved_list: z.uuid(), added: z.number(), already_saved: z.number(), blocked: z.number() }),
);
export type ImportResult = z.infer<typeof importResultSchema>[number];

export async function importContacts(input: ImportInput): Promise<Result<ImportResult>> {
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? TRY_AGAIN };
  const { supabase, workspace } = await requireWorkspace();
  const { data, error } = await supabase.rpc("import_contacts", {
    p_org: workspace.id,
    p_list_name: parsed.data.listName,
    p_consent_source: parsed.data.consentSource,
    p_consent_note: parsed.data.consentNote,
    p_rows: parsed.data.contacts,
  });
  if (error) {
    // P0001 marks messages we wrote ourselves in the migration, so they are safe to show.
    return { ok: false, error: error.code === "P0001" ? `${error.message}. Nothing was saved.` : TRY_AGAIN };
  }
  const result = importResultSchema.parse(data)[0];
  if (!result) return { ok: false, error: TRY_AGAIN };
  revalidatePath("/dashboard/contacts");
  return { ok: true, data: result };
}

async function changeContact(action: "delete_contact" | "block_contact", id: string): Promise<Result<null>> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: TRY_AGAIN };
  const { supabase } = await requireWorkspace();
  const { data, error } = await supabase.rpc(action, { p_id: id });
  if (error) return { ok: false, error: TRY_AGAIN };
  revalidatePath("/dashboard/contacts");
  if (data !== true) return { ok: false, error: "That contact no longer exists, or you can't change it." };
  return { ok: true, data: null };
}

export async function deleteContact(id: string): Promise<Result<null>> {
  return changeContact("delete_contact", id);
}

export async function blockContact(id: string): Promise<Result<null>> {
  return changeContact("block_contact", id);
}
