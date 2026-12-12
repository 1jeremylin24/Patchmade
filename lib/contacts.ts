import { z } from "zod";
import type { Supabase } from "@/lib/workspace";

export const PAGE_SIZE = 50;
// Supabase returns at most this many rows per request and drops the rest without an error.
export const MAX_ROWS_PER_REQUEST = 1000;

export const consentSourceSchema = z.enum(["signup_form", "in_person", "customer", "member", "other"]);

const contactSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  consent_source: consentSourceSchema,
  consent_note: z.string(),
  created_at: z.string(),
  blocked_reason: z.enum(["unsubscribed", "bounced", "complained", "manual"]).nullable(),
  total: z.number(),
});
export type Contact = z.infer<typeof contactSchema>;

const listSchema = z.object({ id: z.uuid(), name: z.string(), contacts: z.number() });
export type ContactList = z.infer<typeof listSchema>;

type Search = { search: string; list: string | null; limit: number; offset: number };

export async function searchContacts(supabase: Supabase, org: string, options: Search): Promise<Contact[]> {
  const { data, error } = await supabase.rpc("search_contacts", {
    p_org: org,
    p_search: options.search,
    p_list: options.list,
    p_limit: options.limit,
    p_offset: options.offset,
  });
  if (error) throw new Error("We couldn't load your contacts. Please try again.");
  return z.array(contactSchema).parse(data);
}

/** Every contact, fetched in batches. */
export async function allContacts(supabase: Supabase, org: string): Promise<Contact[]> {
  const contacts: Contact[] = [];
  for (;;) {
    const batch = await searchContacts(supabase, org, {
      search: "",
      list: null,
      limit: MAX_ROWS_PER_REQUEST,
      offset: contacts.length,
    });
    contacts.push(...batch);
    if (batch.length < MAX_ROWS_PER_REQUEST) return contacts;
  }
}

export async function getLists(supabase: Supabase, org: string): Promise<ContactList[]> {
  const { data, error } = await supabase.rpc("list_summaries", { p_org: org });
  if (error) throw new Error("We couldn't load your lists. Please try again.");
  return z.array(listSchema).parse(data);
}
