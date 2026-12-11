"use client";

import { createBrowserClient } from "@supabase/ssr";

// Supabase client for Client Components (runs in the browser).
// Not used yet; here so features like CSV upload can use it later.
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
