import { z } from "zod";
import type { Supabase } from "@/lib/workspace";
import { getSupabase } from "@/lib/workspace";

// People can ask to join a workspace's list on a public page. Nobody becomes a contact until someone on the team
// approves them, because Patchmade can't email an address to check it belongs to the person who typed it.

const requestSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  created_at: z.string(),
});
export type SignupRequest = z.infer<typeof requestSchema>;

/** Most people the database lets wait at once. Matches request_signup in 0008_signups.sql. */
export const MAX_WAITING = 50;

/**
 * The people waiting to be approved, or null when the database doesn't have the sign-up functions yet (the
 * migration may not have been run). Callers treat null as "this feature isn't switched on here".
 */
export async function listSignupRequests(supabase: Supabase, org: string): Promise<SignupRequest[] | null> {
  const { data, error } = await supabase.rpc("list_signup_requests", { p_org: org });
  if (error) return null;
  const parsed = z.array(requestSchema).safeParse(data);
  return parsed.success ? parsed.data : null;
}

/** The page's token, or null when it is off. */
export async function getSignupToken(supabase: Supabase, org: string): Promise<string | null> {
  const { data, error } = await supabase.rpc("get_signup_page", { p_org: org });
  if (error) return null;
  return z.uuid().nullable().catch(null).parse(data);
}

export async function setSignupPage(supabase: Supabase, org: string, on: boolean, newLink: boolean): Promise<boolean> {
  const { error } = await supabase.rpc("set_signup_page", { p_org: org, p_on: on, p_new_link: newLink });
  return !error;
}

export type Decision = "approved" | "declined" | "blocked" | "missing";

export async function decideSignup(supabase: Supabase, org: string, request: string, approve: boolean): Promise<Decision | null> {
  const { data, error } = await supabase.rpc("decide_signup", { p_org: org, p_request: request, p_approve: approve });
  if (error) return null;
  const parsed = z.enum(["approved", "declined", "blocked", "missing"]).safeParse(data);
  return parsed.success ? parsed.data : null;
}

// ---- Visitors ----

/** The workspace's name for a live token, or null for a link that doesn't work. Throws only when the database can't be reached. */
export async function getSignupPageName(token: string): Promise<string | null> {
  if (!z.uuid().safeParse(token).success) return null;
  const { data, error } = await (await getSupabase()).rpc("signup_page_details", { p_token: token });
  if (error) return null; // also what a database without the migration answers
  return z.array(z.object({ org_name: z.string() })).parse(data)[0]?.org_name ?? null;
}

export type SignupOutcome = "ok" | "invalid" | "demo_address" | "full" | "closed" | "failed";

export async function requestSignup(
  token: string,
  person: { email: string; first: string; last: string },
): Promise<SignupOutcome> {
  if (!z.uuid().safeParse(token).success) return "closed";
  const { data, error } = await (await getSupabase()).rpc("request_signup", {
    p_token: token,
    p_email: person.email,
    p_first: person.first,
    p_last: person.last,
  });
  if (error) return "failed";
  const parsed = z.enum(["ok", "invalid", "demo_address", "full", "closed"]).safeParse(data);
  return parsed.success ? parsed.data : "failed";
}
