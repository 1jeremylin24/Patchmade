"use server";

import { z } from "zod";
import { requestSignup, type SignupOutcome } from "@/lib/signups";

export type JoinState = { ok: true } | { ok: false; error: string } | null;

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email address.").max(254, "That address is too long."),
  first: z.string().trim().max(100, "Keep your first name to 100 characters or fewer."),
  last: z.string().trim().max(100, "Keep your last name to 100 characters or fewer."),
  website: z.string().max(500), // a hidden field people never see, so only a program fills it in
});

const MESSAGES: Record<Exclude<SignupOutcome, "ok">, string> = {
  invalid: "That doesn't look like an email address. Check it and try again.",
  demo_address: "This is a practice workspace, so it only takes example.com, example.org or example.net addresses.",
  full: "A lot of people are waiting to be approved right now. Please try again later.",
  closed: "This sign-up page is closed.",
  failed: "Something went wrong and your request wasn't sent. Please try again.",
};

export async function joinList(token: string, _previous: JoinState, formData: FormData): Promise<JoinState> {
  const text = (name: string): string => String(formData.get(name) ?? "");
  const parsed = schema.safeParse({ email: text("email"), first: text("first"), last: text("last"), website: text("website") });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? MESSAGES.invalid };
  // A program filled in the hidden field. Look like it worked and do nothing.
  if (parsed.data.website) return { ok: true };
  const outcome = await requestSignup(token, parsed.data);
  return outcome === "ok" ? { ok: true } : { ok: false, error: MESSAGES[outcome] };
}
