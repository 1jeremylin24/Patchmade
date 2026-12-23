"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { DEMO_OPEN } from "@/lib/site";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { getSupabase } from "@/lib/workspace";

export type FormState = { error: string } | null;

const BOT_CHECK = "The check that you're a person didn't finish. Wait a few seconds and try again.";
const IN_APP = "If you opened this inside Instagram or TikTok, open patchmade.app/demo in Safari or Chrome.";
const CLOSED = "The demo isn't open yet. Please check back soon.";

// Supabase checks this with Cloudflare when "CAPTCHA protection" is on in its settings.
function botCheck(form: FormData): { captchaToken?: string } {
  const token = form.get("cf-turnstile-response");
  return typeof token === "string" && token ? { captchaToken: token } : {};
}

/** Opens a guest workspace. No email address is asked for, and none is sent. */
export async function startDemo(form: FormData): Promise<FormState> {
  if (!DEMO_OPEN || !getSupabaseEnv()) return { error: CLOSED };
  const supabase = await getSupabase();

  const { data: login } = await supabase.auth.getClaims();
  if (login) {
    const { error } = await supabase.rpc("create_demo_workspace");
    if (!error) redirect("/dashboard");
    // The guest was probably deleted after 24 hours while this browser still held the old login.
    await supabase.auth.signOut({ scope: "local" });
  }

  const { error: signInError } = await supabase.auth.signInAnonymously({ options: botCheck(form) });
  if (signInError) {
    console.error("Guest sign-in failed:", signInError.code, signInError.status);
    if (signInError.code === "captcha_failed") return { error: `${BOT_CHECK} ${IN_APP}` };
    return { error: signInError.status === 429 ? "The demo is busy. Please try again in a few minutes." : CLOSED };
  }
  const { error } = await supabase.rpc("create_demo_workspace");
  if (error) {
    console.error("Creating a demo workspace failed:", error.code);
    return { error: "We couldn't set up your demo. Please try again." };
  }
  redirect("/dashboard");
}

const credentials = z.object({ email: z.email(), password: z.string().min(1).max(200) });

/** For the presenter accounts created by hand in Supabase. There is no public sign-up yet. */
export async function signIn(form: FormData): Promise<FormState> {
  const parsed = credentials.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "Enter your email address and password." };
  if (!getSupabaseEnv()) return { error: "Signing in isn't available right now." };

  const supabase = await getSupabase();
  const { error: signInError } = await supabase.auth.signInWithPassword({ ...parsed.data, options: botCheck(form) });
  if (signInError?.code === "captcha_failed") return { error: BOT_CHECK };
  // The same message for every cause, so this form can't reveal who has an account.
  if (signInError) return { error: "That email and password don't match an account." };
  const { error } = await supabase.rpc("create_demo_workspace");
  if (error) return { error: "We couldn't open your workspace. Please try again." };
  redirect("/dashboard");
}

export async function signOut(): Promise<void> {
  const supabase = await getSupabase();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
