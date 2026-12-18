import { defineConfig, devices } from "@playwright/test";

// Browser tests use the production build and a stand-in Supabase (tests/support/fake-supabase.mjs).
// `pnpm test:e2e` builds with these settings first, because Next.js copies NEXT_PUBLIC_ values in at build time.
// Set E2E_PORT if another program already uses 3100 on your machine.
const PORT = process.env.E2E_PORT ?? "3100";

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${PORT}`, trace: "on-first-retry" },
  webServer: [
    { command: "node tests/support/fake-supabase.mjs", url: "http://localhost:54321/ready", reuseExistingServer: false },
    { command: "node tests/support/build-and-start.mjs", url: `http://localhost:${PORT}`, reuseExistingServer: false, timeout: 180_000 },
  ],
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 740 }, hasTouch: true } },
  ],
});
