import { z } from "zod";
import { getSupabase } from "@/lib/workspace";

const detailsSchema = z.object({ sender_name: z.string(), masked_email: z.string(), done: z.boolean() });
export type UnsubscribeDetails = z.infer<typeof detailsSchema>;

export async function getUnsubscribeDetails(token: string): Promise<UnsubscribeDetails | null> {
  if (!z.uuid().safeParse(token).success) return null;
  const { data, error } = await (await getSupabase()).rpc("unsubscribe_details", { p_token: token });
  if (error) throw new Error("We couldn't open this page. Please try again.");
  return z.array(detailsSchema).parse(data)[0] ?? null;
}

/** "done", "unknown" for a link that doesn't exist, or "failed" when it's worth trying again. */
export async function unsubscribe(token: string): Promise<"done" | "unknown" | "failed"> {
  if (!z.uuid().safeParse(token).success) return "unknown";
  const { data, error } = await (await getSupabase()).rpc("unsubscribe", { p_token: token });
  if (error) return "failed";
  return data === true ? "done" : "unknown";
}
