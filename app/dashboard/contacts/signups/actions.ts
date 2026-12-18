"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { TRY_AGAIN, type Result } from "@/lib/result";
import { decideSignup, listSignupRequests, setSignupPage, type Decision } from "@/lib/signups";
import { requireWorkspace } from "@/lib/workspace";

const NOT_ALLOWED = "Only people who can edit this workspace can do that.";
const PATH = "/dashboard/contacts/signups";

/** Turns the sign-up page on or off, or replaces its link (the old link then stops working). */
export async function turnSignupPage(on: boolean, newLink: boolean): Promise<Result<null>> {
  const input = z.object({ on: z.boolean(), newLink: z.boolean() }).safeParse({ on, newLink });
  if (!input.success) return { ok: false, error: TRY_AGAIN };
  const { supabase, workspace } = await requireWorkspace();
  if (workspace.role === "viewer") return { ok: false, error: NOT_ALLOWED };
  if (!(await setSignupPage(supabase, workspace.id, input.data.on, input.data.newLink))) return { ok: false, error: TRY_AGAIN };
  revalidatePath(PATH);
  return { ok: true, data: null };
}

export async function decide(id: string, approve: boolean): Promise<Result<Decision>> {
  const input = z.object({ id: z.uuid(), approve: z.boolean() }).safeParse({ id, approve });
  if (!input.success) return { ok: false, error: TRY_AGAIN };
  const { supabase, workspace } = await requireWorkspace();
  if (workspace.role === "viewer") return { ok: false, error: NOT_ALLOWED };
  const decision = await decideSignup(supabase, workspace.id, input.data.id, input.data.approve);
  if (!decision) return { ok: false, error: TRY_AGAIN };
  revalidatePath(PATH);
  revalidatePath("/dashboard/contacts");
  return { ok: true, data: decision };
}

/** Says yes or no to everyone waiting. Returns how many were added, and how many were left out because they are blocked. */
export async function decideAll(approve: boolean): Promise<Result<{ added: number; blocked: number }>> {
  const input = z.boolean().safeParse(approve);
  if (!input.success) return { ok: false, error: TRY_AGAIN };
  const { supabase, workspace } = await requireWorkspace();
  if (workspace.role === "viewer") return { ok: false, error: NOT_ALLOWED };
  const waiting = await listSignupRequests(supabase, workspace.id);
  if (!waiting) return { ok: false, error: TRY_AGAIN };
  let added = 0;
  let blocked = 0;
  for (const request of waiting) {
    const decision = await decideSignup(supabase, workspace.id, request.id, input.data);
    if (decision === "approved") added += 1;
    if (decision === "blocked") blocked += 1;
  }
  revalidatePath(PATH);
  revalidatePath("/dashboard/contacts");
  return { ok: true, data: { added, blocked } };
}
