import { expect, test } from "@playwright/test";

// People who find text hard to read set it larger on their phone. WCAG asks for pages to survive double size.
test("with text at double size, nothing runs off the side or overlaps in the menu", async ({ page }) => {
  await page.addInitScript(() => {
    addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "200%"));
  });
  const expectFits = async (path: string): Promise<void> => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  };
  for (const path of ["/", "/login", "/privacy", "/terms", "/accessibility", "/status", "/demo"]) await expectFits(path);
  await page.getByRole("button", { name: "Start the demo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Send your first campaign" })).toBeVisible();
  for (const path of ["", "/contacts", "/contacts/import", "/templates", "/templates/new", "/campaigns"]) {
    await expectFits(`/dashboard${path}`);
  }
  const links = page.getByRole("navigation", { name: "Dashboard" }).getByRole("link");
  for (const link of await links.all()) {
    expect(await link.evaluate((el) => el.scrollWidth - el.clientWidth), await link.innerText()).toBeLessThanOrEqual(0);
  }

  // The screens where someone decides whether to send.
  const fits = async (screen: string): Promise<void> => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, screen).toBeLessThanOrEqual(0);
  };
  await page.goto("/dashboard/templates/new?starter=newsletter");
  await page.getByRole("button", { name: "Save template" }).click({ timeout: 5000 });
  await page.waitForURL(/templates\/[0-9a-f-]{36}/);
  await page.goto("/dashboard/campaigns/new");
  await page.locator("#template").selectOption({ index: 1 });
  await page.locator("#list").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Check before sending" }).click();
  await expect(page.getByText("This goes to")).toBeVisible();
  await fits("check before sending");
  await page.getByRole("button", { name: "Send to 7 people" }).click();
  await page.waitForURL(/campaigns\/[0-9a-f-]{36}/);
  await expect(page.getByRole("timer")).toBeVisible();
  await fits("countdown");
  await page.request.post("http://localhost:54321/test/send-now", { data: { id: page.url().split("/").pop() } });
  await page.reload();
  await expect(page.getByText("7 of 7")).toBeVisible();
  await fits("report");
});
