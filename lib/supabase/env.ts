// Reads the Supabase settings from environment variables.
// NEXT_PUBLIC_* values are inlined by `next build`, so they must exist at BUILD time
// (in .env.local locally, or as build variables in Cloudflare). See README.
export type SupabaseEnv = { url: string; anonKey: string };

export function getSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return { url, anonKey };
}
