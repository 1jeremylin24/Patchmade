import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseEnv } from "./env";

// Supabase client for Server Components, Server Actions and Route Handlers.
// It reads and writes the auth session through cookies, which we will need once login is added.
export async function createSupabaseServerClient(env: SupabaseEnv) {
  const cookieStore = await cookies();

  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot set cookies. Safe to ignore until auth
          // middleware is added to refresh sessions.
        }
      },
    },
  });
}
