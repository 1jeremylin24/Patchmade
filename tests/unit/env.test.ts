import { afterEach, expect, test, vi } from "vitest";
import { getSupabaseEnv } from "@/lib/supabase/env";

afterEach(() => vi.unstubAllEnvs());

test("returns both values when they are set", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-key");
  expect(getSupabaseEnv()).toEqual({ url: "https://example.supabase.co", anonKey: "test-key" });
});

test("returns null when either value is missing", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
  expect(getSupabaseEnv()).toBeNull();
});
