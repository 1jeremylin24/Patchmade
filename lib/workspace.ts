import { cache } from "react";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Supabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;

const workspaceSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  postal_address: z.string(),
  is_demo: z.boolean(),
  expires_at: z.string().nullable(),
  role: z.enum(["owner", "editor", "viewer"]),
});
export type Workspace = z.infer<typeof workspaceSchema>;

export async function getSupabase(): Promise<Supabase> {
  const env = getSupabaseEnv();
  if (!env) throw new Error("The database settings are missing. See README, step 3.");
  return createSupabaseServerClient(env);
}

/** The signed-in person's workspace, or null. Cached, so a page and its layout share one lookup. */
export const getWorkspace = cache(async (): Promise<Workspace | null> => {
  if (!getSupabaseEnv()) return null;
  const supabase = await getSupabase();
  // getClaims checks the login is genuine. getSession would trust whatever the cookie says.
  const { data: login } = await supabase.auth.getClaims();
  if (!login) return null;
  const { data, error } = await supabase.rpc("my_workspace");
  if (error) throw new Error("We couldn't open your workspace. Please try again.");
  return z.array(workspaceSchema).parse(data)[0] ?? null;
});

/**
 * Call this in every dashboard page and action, not only in the layout: Next.js can run a page
 * without re-running its layout. The database rules are still what protects the data.
 */
export async function requireWorkspace(): Promise<{ supabase: Supabase; workspace: Workspace }> {
  const workspace = await getWorkspace();
  if (!workspace) redirect("/demo");
  return { supabase: await getSupabase(), workspace };
}
