import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = ["/", "/status", "/demo", "/login", "/privacy", "/terms", "/accessibility", "/no-such-page"];

for (const path of pages) {
  test(`${path} is accessible, fits the screen and logs no errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      // The browser itself logs the 404 we ask for on purpose.
      if (m.type() === "error" && path !== "/no-such-page") errors.push(m.text());
    });

    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("the home page says the product is unfinished", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("It can't send email yet")).toBeVisible();
  await expect(page.getByText("Today every send is practice")).toBeVisible();
});

test("the story walks through one send, and without motion it is a still picture of the result", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const story = page.locator("#story");
  await expect(story.getByRole("heading", { name: "One send, start to finish" })).toBeVisible();
  for (const step of ["Drop in the spreadsheet", "See what's wrong, and why", "Nobody gets a surprise", "Send it. Then take it back."]) {
    await expect(story.getByText(step)).toBeVisible();
  }
  // The still picture shows the finished check, taken from the same import code the app uses.
  await expect(story.getByText("Goes to 3 people. 3 left off.")).toBeVisible();
  await expect(story.getByText("Good to go")).toBeVisible();
});

test("the flashy layer keeps the real headline and can be paused", async ({ page }) => {
  await page.goto("/");
  // The word falls into typos for a moment, but the page's real words never change.
  await expect(page.getByRole("heading", { level: 1, name: "Email your club without the mistakes" })).toBeVisible();
  const toggle = page.getByRole("button", { name: "Pause animations" }).first();
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(page.getByRole("button", { name: "Play animations" }).first()).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Play animations" }).first().click();
  await expect(page.locator("html")).not.toHaveAttribute("data-motion", "off");
});

test("visitors can fix the example email with the keyboard alone", async ({ page }) => {
  await page.goto("/");
  const status = page.getByRole("main").getByRole("status");
  await expect(status).toHaveText("3 things to fix");
  await page.getByRole("button", { name: "Remove it" }).press("Enter");
  await expect(status).toHaveText("2 things to fix");
  await expect(page.getByRole("button", { name: "Add a fallback" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Hi there,")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("Ready for 7 people");
  const { violations } = await new AxeBuilder({ page }).include("#try").analyze();
  expect(violations).toEqual([]);
  await page.getByRole("button", { name: "Put the mistakes back" }).click();
  await expect(status).toHaveText("3 things to fix");
});

test("keyboard users can skip to the content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});

test("only public pages are offered to search engines", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://patchmade.app");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);

  for (const path of ["/status", "/demo", "/login"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  }

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap.match(/<loc>.*?<\/loc>/g)).toEqual(
    ["", "/privacy", "/terms", "/accessibility"].map((path) => `<loc>https://patchmade.app${path}</loc>`),
  );
  expect(await (await request.get("/robots.txt")).text()).toContain("https://patchmade.app/sitemap.xml");
});

test("sharing image and icons exist", async ({ page, request }) => {
  await page.goto("/");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(image).toContain("https://patchmade.app/opengraph-image.png");
  for (const path of ["/opengraph-image.png", "/apple-icon.png", "/favicon.ico"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("www forwards to the main address", async ({ request }) => {
  const res = await request.get("/status?x=1", { headers: { Host: "www.patchmade.app" }, maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toBe("https://patchmade.app/status?x=1");
});

test("pages send security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("clicking a name shows the email that person gets", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.locator("#try").getByRole("button", { name: new RegExp(`^${name}`) });
  await expect(tab("George")).toHaveAttribute("aria-pressed", "true");
  await tab("Ben").click();
  await expect(page.getByText("Hi Ben,")).toBeVisible();
  await tab("Hana").click();
  await expect(page.getByText("Hana gets nothing")).toBeVisible();
  await page.getByRole("button", { name: "Add a fallback" }).click(); // fixing something shows the result
  await expect(page.getByText("Hi there,")).toBeVisible();
});

test("the address check judges what visitors type and offers a fix", async ({ page }) => {
  await page.goto("/");
  const section = page.getByRole("region", { name: /careful friend/ });
  const field = section.getByLabel(/Type any address/);
  await section.getByRole("button", { name: "Change to kavya@example.com" }).click();
  await expect(field).toHaveValue("kavya@example.com");
  await expect(section.getByText("That looks complete").first()).toBeVisible();
  await field.fill("sam@gmial.com");
  await expect(section.getByRole("button", { name: "Change to sam@gmail.com" })).toBeVisible();
  await field.fill("nobody");
  await expect(section.getByText("That isn't a complete address").first()).toBeVisible();
  await field.fill("");
  await expect(section.getByText("Waiting for an address").first()).toBeVisible();
  await field.fill(`${"a".repeat(245)}@b.com`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the practice send can be undone, or left to go", async ({ page }) => {
  await page.goto("/");
  const section = page.getByRole("region", { name: "Five minutes to take it back" });
  await section.getByRole("button", { name: "Send to 7 people" }).click();
  await expect(section.getByRole("timer")).toHaveText(/^(5:00|4:5\d)$/);
  await section.getByRole("button", { name: "Undo" }).click();
  await expect(section.getByText("Taken back")).toBeVisible();
  await section.getByRole("button", { name: "Send it again" }).click();
  await section.getByRole("button", { name: "Skip the wait" }).click();
  await expect(section.getByText("It's gone")).toBeVisible();
  await expect(section.getByRole("button", { name: "Send it again" })).toBeFocused();
});

test("people can read the terms and privacy page before starting the demo", async ({ page }) => {
  await page.goto("/demo");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "Privacy page" })).toHaveAttribute("href", "/privacy");
  await main.getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Terms" })).toBeVisible();
});

test("on a phone, the Start button is on the first screen, even with the bot check above it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 }); // an iPhone inside Instagram's browser
  await page.goto("/demo");
  const button = await page.getByRole("button", { name: "Start the demo" }).boundingBox();
  const botCheck = 72 + 16; // the height and margin it has on the live site. Tests run without it.
  expect(button!.y + button!.height + botCheck).toBeLessThanOrEqual(664);
  await expect(page.getByText("No email is ever sent.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Tell us what happened" })).toHaveAttribute("href", /^mailto:/);
});

test("the file for security researchers hasn't expired", async ({ request }) => {
  const text = await (await request.get("/.well-known/security.txt")).text();
  const expires = text.match(/^Expires: (.+)$/m)?.[1] ?? "";
  expect(new Date(expires).getTime()).toBeGreaterThan(Date.now());
});
