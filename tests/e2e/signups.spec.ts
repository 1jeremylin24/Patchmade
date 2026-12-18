import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";

async function startDemo(page: Page): Promise<void> {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Start the demo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Send your first campaign" })).toBeVisible();
}

/** Turns the page on and returns the address people would open. */
async function openSignupPage(page: Page): Promise<string> {
  await page.goto("/dashboard/contacts/signups");
  await expect(page.getByText("The sign-up page is off.")).toBeVisible();
  await page.getByRole("button", { name: "Turn on the sign-up page" }).click();
  const link = page.getByLabel("Your sign-up page address");
  await expect(link).toBeVisible();
  const url = await link.inputValue();
  expect(url).toMatch(/\/join\/[0-9a-f-]{36}$/);
  return url;
}

/** Someone who isn't signed in, in a window of their own. */
async function visitorAt(browser: Browser, url: string): Promise<Page> {
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(url);
  return visitor;
}

test("a visitor asks to join, and the team approves them", async ({ page, browser }) => {
  await startDemo(page);
  const url = await openSignupPage(page);

  const visitor = await visitorAt(browser, url);
  await expect(visitor.getByRole("heading", { level: 1, name: /^Join .+ email list$/ })).toBeVisible();

  // A real address is refused in a practice workspace, with a reason.
  await visitor.getByLabel("Email address").fill("someone@gmail.com");
  await visitor.getByRole("button", { name: "Ask to join" }).click();
  await expect(visitor.getByText(/practice workspace/)).toBeVisible();

  await visitor.getByLabel("Email address").fill("Nia.Okoro@Example.com");
  await visitor.getByLabel(/First name/).fill("Nia");
  await visitor.getByRole("button", { name: "Ask to join" }).click();
  await expect(visitor.getByText(/Your request is with/)).toBeVisible();

  // Asking again, or a different tidy-up of the same address, changes nothing and says the same thing.
  await visitor.reload();
  await visitor.getByLabel("Email address").fill("nia.okoro@example.com");
  await visitor.getByRole("button", { name: "Ask to join" }).click();
  await expect(visitor.getByText(/Your request is with/)).toBeVisible();

  // The team sees one person waiting, and a badge on the contacts page. Nobody has been added yet.
  await page.goto("/dashboard/contacts");
  await expect(page.getByRole("link", { name: /Sign-up page.*1 waiting/ })).toBeVisible();
  await expect(page.getByText("nia.okoro@example.com")).toHaveCount(0);
  await page.getByRole("link", { name: /Sign-up page/ }).click();
  await expect(page.getByRole("heading", { name: "Waiting for you (1)" })).toBeVisible();
  await expect(page.getByText("nia.okoro@example.com")).toBeVisible();

  await page.getByRole("button", { name: "Approve nia.okoro@example.com" }).click();
  await expect(page.getByText("nia.okoro@example.com was added to your Sign-ups list.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Waiting for you (0)" })).toBeVisible();

  await page.goto("/dashboard/contacts");
  const row = page.getByRole("listitem").filter({ hasText: "nia.okoro@example.com" });
  await expect(row).toContainText("Nia");
  await expect(row).toContainText("Signed up on a form");
});

test("declining adds nobody, and a closed or made-up address says it doesn't work", async ({ page, browser }) => {
  await page.goto("/join/nonsense");
  await expect(page.getByRole("heading", { level: 1, name: "This link doesn't work" })).toBeVisible();

  await startDemo(page);
  const url = await openSignupPage(page);
  const visitor = await visitorAt(browser, url);
  await visitor.getByLabel("Email address").fill("maybe@example.org");
  await visitor.getByRole("button", { name: "Ask to join" }).click();
  await expect(visitor.getByText(/Your request is with/)).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Decline maybe@example.org" }).click();
  await expect(page.getByText("maybe@example.org was declined.")).toBeVisible();
  await expect(page.getByText("Nobody is waiting.")).toBeVisible();

  // Turning the page off closes the address that was shared.
  await page.getByRole("button", { name: "Turn off the sign-up page" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Turn off", exact: true }).click();
  await expect(page.getByText("The sign-up page is off.")).toBeVisible();
  await visitor.goto(url);
  await expect(visitor.getByRole("heading", { level: 1, name: "This link doesn't work" })).toBeVisible();
});

test("a program that fills in the hidden field looks like it worked and queues nobody", async ({ page, browser }) => {
  await startDemo(page);
  const url = await openSignupPage(page);
  const visitor = await visitorAt(browser, url);
  await visitor.getByLabel("Email address").fill("robot@example.com");
  await visitor.evaluate(() => {
    (document.querySelector('input[name="website"]') as HTMLInputElement).value = "http://spam.example";
  });
  await visitor.getByRole("button", { name: "Ask to join" }).click();
  await expect(visitor.getByText(/Your request is with/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Waiting for you (0)" })).toBeVisible();
});

test("the join page and the team's page are accessible and fit at double text size", async ({ page, browser }) => {
  await startDemo(page);
  const url = await openSignupPage(page);
  const visitor = await visitorAt(browser, url);

  for (const target of [visitor, page]) {
    const { violations } = await new AxeBuilder({ page: target })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  }

  for (const target of [visitor, page]) {
    await target.addInitScript(() => {
      addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "200%"));
    });
    await target.reload();
    await expect(target.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await target.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, target.url()).toBeLessThanOrEqual(0);
  }
});
