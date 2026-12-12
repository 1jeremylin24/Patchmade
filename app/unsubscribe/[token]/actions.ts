"use server";

import { revalidatePath } from "next/cache";
import { unsubscribe } from "@/lib/unsubscribe";

export async function confirmUnsubscribe(token: string): Promise<{ error: string } | null> {
  const result = await unsubscribe(token);
  if (result !== "done") return { error: "That didn't work, so you're still on the list. Please try again." };
  revalidatePath(`/unsubscribe/${token}`);
  return null;
}
