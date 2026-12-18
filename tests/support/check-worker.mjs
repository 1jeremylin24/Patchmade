// Runs the demo on Cloudflare's own runtime, because some bugs only show up there.
// Usage: pnpm test:worker
import { execSync, spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { chromium } from "@playwright/test";

const URL = "http://localhost:8796";
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-key",
  NEXT_PUBLIC_DEMO_OPEN: "true",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA", // Cloudflare's public "always passes" key
};

// Start clean: files left over from another build can end up in this one.
for (const folder of [".next", ".open-next"]) rmSync(folder, { recursive: true, force: true });
execSync("pnpm exec opennextjs-cloudflare build", { env, stdio: "ignore" });
const servers = [
  spawn("node", ["tests/support/fake-supabase.mjs"], { stdio: "ignore" }),
  // Without --host, wrangler pretends to be patchmade.app, and redirects then load pages from the live site.
  spawn("node", ["node_modules/wrangler/bin/wrangler.js", "dev", "--port", "8796", "--host", "localhost:8796"], {
    stdio: "ignore",
  }),
];

async function ready(url) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${url} did not start`);
}

let failed = false;
const browser = await chromium.launch();
try {
  await Promise.all([ready("http://localhost:54321/ready"), ready(`${URL}/robots.txt`)]);
  const page = await browser.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));

  // Cloudflare builds even "static" pages on request, so a page that worked in Node can still fail here.
  for (const path of ["/", "/login", "/unsubscribe/not-a-token"]) {
    const { status } = await fetch(URL + path);
    if (status !== 200) throw new Error(`${path} answered ${status}`);
  }

  await page.goto(`${URL}/demo`);
  await page.waitForFunction(() => document.querySelector("[name=cf-turnstile-response]")?.value);
  await page.getByRole("button", { name: "Start the demo" }).click();
  await page.getByRole("link", { name: "Contacts", exact: true }).click();
  await page.getByText("8 contacts").waitFor().catch((error) => {
    throw new Error(`${error.message}\n${errors.join("\n")}`);
  });
  await page.getByRole("link", { name: "Import contacts" }).click();
  await page.getByLabel("CSV file").setInputFiles("public/samples/messy-contacts.csv");
  await page.getByRole("button", { name: "Check contacts" }).click();
  await page.getByLabel("Add them to list").fill("Worker check");
  await page.getByLabel("How did these people agree").selectOption("member");
  await page.getByRole("button", { name: "Import 4 contacts" }).click();
  await page.getByRole("heading", { name: "Import finished" }).waitFor();
  await page.goto(`${URL}/dashboard/templates/new?starter=newsletter`);
  await page.getByRole("button", { name: "Save template" }).click();
  await page.getByRole("link", { name: "Check and send it" }).click();
  await page.getByLabel("Send to").selectOption({ label: "Garden members" });
  await page.getByRole("button", { name: "Check before sending" }).click();
  await page.getByRole("button", { name: /^Send to/ }).click();
  await page.frameLocator('iframe[title="The email in this campaign"]').getByText("Hi Amara,").waitFor();
  await page.getByRole("button", { name: "Skip the wait" }).click();
  await page.getByText("people handled").waitFor();
  const exported = await page.request.get(`${URL}/dashboard/contacts/export`);
  if ((await exported.text()).trim().split("\r\n").length !== 12) throw new Error("The export is incomplete");
  const visitor = await fetch(`${URL}/dashboard/contacts`, { redirect: "manual" });
  if (!visitor.headers.get("location")?.endsWith("/demo")) throw new Error("A visitor could open the dashboard");
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("The demo works on the Cloudflare runtime.");
} catch (error) {
  failed = true;
  console.error(error.message);
} finally {
  await browser.close();
  for (const { pid } of servers) {
    if (process.platform === "win32") execSync(`taskkill /PID ${pid} /T /F`, { stdio: "ignore" });
    else process.kill(pid, "SIGKILL");
  }
}
process.exit(failed ? 1 : 0);
