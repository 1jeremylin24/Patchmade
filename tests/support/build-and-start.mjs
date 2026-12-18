// Builds the site pointed at the stand-in Supabase and starts it. Real keys are never used in tests,
// because values set here win over .env.local.
import { execSync, spawn } from "node:child_process";

const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-key",
  NEXT_PUBLIC_DEMO_OPEN: "true",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "", // no bot check here; test:worker covers it
};
const next = "node_modules/next/dist/bin/next";
execSync(`node ${next} build`, { env, stdio: "inherit" });
const server = spawn("node", [next, "start", "-p", process.env.E2E_PORT ?? "3100"], { env, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill());
