import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = ["/", "/status", "/dashboard/contacts", "/dashboard/templates", "/dashboard/campaigns", "/no-such-page"];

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
  await expect(page.getByText("None of this works yet")).toBeVisible();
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

  for (const path of ["/status", "/dashboard/contacts"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  }

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap.match(/<loc>.*?<\/loc>/g)).toEqual(["<loc>https://patchmade.app</loc>"]);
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
