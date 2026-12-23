import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "../support/accessible";

async function saveStarter(page: Page, starter: string, subject?: string): Promise<void> {
  await page.goto(`/dashboard/templates/new?starter=${starter}`);
  if (subject !== undefined) await page.getByLabel("Subject", { exact: true }).fill(subject);
  await page.getByRole("button", { name: "Save template" }).click();
  await expect(page).toHaveURL(/templates\/[0-9a-f-]{36}$/);
}

async function startWithTemplate(page: Page): Promise<void> {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Start the demo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Send your first campaign" })).toBeVisible();
  await page.getByRole("link", { name: "Contacts", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Contacts" })).toBeVisible();
  await saveStarter(page, "newsletter");
}

async function check(page: Page, template = "Newsletter"): Promise<void> {
  await page.goto("/dashboard/campaigns/new");
  await page.getByLabel("Template").selectOption({ label: template });
  await page.getByLabel("Send to").selectOption({ label: "Garden members" });
  await page.getByRole("button", { name: "Check before sending" }).click();
}

const campaignId = (page: Page) => page.url().split("/").pop();
const skipAhead = async (page: Page) => {
  const response = await page.request.post("http://localhost:54321/test/send-now", { data: { id: campaignId(page) } });
  expect(response.ok()).toBe(true);
};

/** The banner's link is on every demo page. Campaign pages also ask right where the person is looking. */
async function expectFeedbackLinks(page: Page): Promise<void> {
  const links = page.getByRole("link", { name: "Tell us what's missing" });
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    const mail = new URL((await link.getAttribute("href"))!);
    expect(mail.protocol).toBe("mailto:");
    expect(mail.searchParams.get("subject")).toBe("Patchmade feedback");
    expect(mail.searchParams.get("body")).toContain("What is missing?");
    // Some in-app browsers can't open a mail link, so the address must be readable too.
    await expect(link.locator("..")).toContainText(`(${mail.pathname})`);
  }
  await expect(page.getByRole("main").getByText("What would stop your group using it?")).toBeVisible();
}

test("check, send, undo, send again, and read the report", async ({ page }) => {
  await startWithTemplate(page);
  await page.getByRole("link", { name: "Campaigns" }).click();
  await expect(page.getByText("No campaigns yet")).toBeVisible();
  await expect(page.getByRole("link", { name: "Tell us what's missing" })).toHaveCount(1);
  await expectAccessible(page);

  await check(page);
  await expect(page.getByRole("heading", { name: "This goes to 7 people" })).toBeFocused();
  await expect(page.getByText("1 person on this list unsubscribed or is blocked")).toBeVisible();
  await expect(page.getByText("1 person has no first name")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Send to 7 people" }).click();

  await expect(page.getByRole("timer")).toHaveText(/Sends in 4:\d\d/);
  await expectFeedbackLinks(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Undo: don't send this" }).click();
  await expect(page.getByText("You cancelled this before anything was sent.")).toBeVisible();
  await expectFeedbackLinks(page);
  await expectAccessible(page);

  await check(page);
  await expect(page.getByText("in the last 24 hours")).toHaveCount(0);
  await page.getByRole("button", { name: "Send to 7 people" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await skipAhead(page);
  await expect(page.getByText("7 of 7 people handled")).toBeVisible({ timeout: 15_000 }); // updates by itself
  await expect(page.getByRole("button", { name: /Undo|Stop/ })).toHaveCount(0);
  await expectFeedbackLinks(page);
  await expectAccessible(page);

  // The start page works out for itself what's been done: everything except importing a list.
  await page.getByRole("link", { name: "Start", exact: true }).click();
  await expect(page.getByText("4 of 5 done")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Keep going" })).toBeVisible();
  await expectAccessible(page);

  await check(page);
  await expect(page.getByText("you emailed 7 people of these in the last 24 hours")).toBeVisible();
});

test("a double click on Send creates one campaign", async ({ page }) => {
  await startWithTemplate(page);
  await check(page);
  await page.getByRole("button", { name: "Send to 7 people" }).dblclick();
  await expect(page.getByRole("timer")).toBeVisible();
  await page.goto("/dashboard/campaigns");
  await expect(page.getByRole("list", { name: "Campaigns" }).getByRole("listitem")).toHaveCount(1);
});

test("a template with mistakes cannot be sent", async ({ page }) => {
  await startWithTemplate(page);
  await saveStarter(page, "reminder", "Re: {{first_name}}");
  await check(page, "Short reminder");
  await expect(page.getByText("starts like a reply")).toBeVisible();
  await expect(page.getByText("with no fallback")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Send to/ })).toHaveCount(0);
});

test("changing anything after the check means checking again", async ({ page }) => {
  await startWithTemplate(page);
  await check(page);
  await expect(page.getByRole("button", { name: "Send to 7 people" })).toBeVisible();
  await page.getByLabel("Later").check();
  await expect(page.getByRole("button", { name: /^(Send to|Schedule for)/ })).toHaveCount(0);
});

test("scheduling uses the visitor's own time zone and refuses the past", async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: "America/New_York" });
  const page = await context.newPage();
  await startWithTemplate(page);
  await page.goto("/dashboard/campaigns/new");
  await page.getByLabel("Template").selectOption({ label: "Newsletter" });
  await page.getByLabel("Send to").selectOption({ label: "Garden members" });
  await page.getByLabel("Later").check();
  await expect(page.getByText("America/New_York")).toBeVisible();
  await page.getByLabel("Date and time").fill("2020-01-01T09:00");
  await page.getByRole("button", { name: "Check before sending" }).click();
  await page.getByRole("button", { name: "Schedule for 7 people" }).click();
  await expect(page.getByText("in the future")).toBeVisible();

  const day = new Date(Date.now() + 3 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  await page.getByLabel("Date and time").fill(`${day}T09:00`);
  await page.getByRole("button", { name: "Check before sending" }).click();
  await page.getByRole("button", { name: "Schedule for 7 people" }).click();
  await expect(page.getByRole("timer")).toHaveText("Waiting for its time");
  await expect(page.getByText(/9:00\sAM/)).toBeVisible();
  await context.close();
});

test("another guest's campaign address shows Not found", async ({ page, browser }) => {
  await startWithTemplate(page);
  await check(page);
  await page.getByRole("button", { name: "Send to 7 people" }).click();
  await expect(page.getByRole("timer")).toBeVisible();

  const context = await browser.newContext();
  const other = await context.newPage();
  await startWithTemplate(other);
  await other.goto(page.url());
  await expect(other.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await context.close();
});

test("unsubscribing from a campaign blocks the next one", async ({ page, browser, request }) => {
  await startWithTemplate(page);
  await check(page);
  await page.getByRole("button", { name: "Send to 7 people" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await skipAhead(page);
  await expect(page.getByText("7 of 7 people handled")).toBeVisible({ timeout: 15_000 });
  const link = (email: string) =>
    page.getByRole("link", { name: `Unsubscribe page: ${email}` }).getAttribute("href");
  const [ben, amara] = [await link("ben.hartley@example.com"), await link("amara.okafor@example.com")];

  // Someone else entirely: no login, no cookies.
  const context = await browser.newContext();
  const visitor = await context.newPage();
  await visitor.goto(ben!);
  await expect(visitor.getByRole("heading", { name: "Stop getting email from Riverside Community Garden?" })).toBeVisible();
  await expectAccessible(visitor);
  await visitor.reload(); // opening the page, as a scanner would, must not unsubscribe anyone
  await visitor.getByRole("button", { name: "Unsubscribe" }).click();
  await expect(visitor.getByRole("heading", { name: "You're unsubscribed" })).toBeVisible();
  await visitor.goto("/unsubscribe/nonsense");
  await expect(visitor.getByRole("heading", { name: "This link doesn't work" })).toBeVisible();
  await context.close();

  // What a mail app's own Unsubscribe button sends.
  const oneClick = await request.post(`/api${amara}`, { form: { "List-Unsubscribe": "One-Click" }, maxRedirects: 0 });
  expect(oneClick.status()).toBe(200);
  expect((await request.post("/api/unsubscribe/nonsense")).status()).toBe(404);

  await page.getByRole("button", { name: "Pretend it bounced: chitra.rao@example.org" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Pretend it bounced" }).click();
  await expect(page.getByText("2 people unsubscribed.")).toBeVisible();
  await expect(page.getByRole("term").filter({ hasText: "Bounced" })).toBeVisible();
  await expectAccessible(page);

  await check(page);
  await expect(page.getByRole("heading", { name: "This goes to 4 people" })).toBeVisible();
});

test("someone showing the demo can skip the wait", async ({ page }) => {
  await startWithTemplate(page);
  await check(page);
  await page.getByRole("button", { name: "Send to 7 people" }).click();
  await page.getByRole("button", { name: "Skip the wait" }).click();
  await expect(page.getByText("7 of 7 people handled")).toBeVisible();
});

test("the approved email can be read again during the wait, as someone on the list gets it", async ({ page }) => {
  await startWithTemplate(page);
  await saveStarter(page, "reminder", "{{first_name|Friend}}, a reminder");
  await check(page, "Short reminder");
  await page.getByRole("button", { name: "Send to 7 people" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Friend, a reminder" })).toBeVisible();
  const email = page.getByRole("region", { name: "Read it once more" });
  await expect(email.getByText("Amara, a reminder")).toBeVisible();
  await expect(page.frameLocator('iframe[title="The email in this campaign"]').getByText("Hi Amara,")).toBeVisible();
  await expectAccessible(page);
});

test("Undo still works when the email preview can't be loaded", async ({ page }) => {
  await startWithTemplate(page);
  await check(page);
  await page.getByRole("button", { name: "Send to 7 people" }).click();
  await expect(page.getByRole("region", { name: "Read it once more" })).toBeVisible();
  await page.request.post("http://localhost:54321/test/break-preview", { data: { id: campaignId(page) } });
  await page.reload();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByRole("region", { name: "Read it once more" })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo: don't send this" }).click();
  await expect(page.getByRole("heading", { name: "Taken back" })).toBeVisible();
});

test("the report downloads as a file with everyone in it and no secret links", async ({ page }) => {
  await startWithTemplate(page);
  await check(page);
  await page.getByRole("button", { name: "Send to 7 people" }).click();
  await page.getByRole("button", { name: "Skip the wait" }).click();
  await expect(page.getByText("7 of 7 people handled")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download this report (CSV)" })).toBeVisible();

  const response = await page.request.get(`/dashboard/campaigns/${campaignId(page)}/report`);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-disposition"]).toContain("attachment");
  expect(response.headers()["cache-control"]).toContain("no-store");
  const body = await response.text();
  // toCsv starts the file with a byte-order mark (code 65279) so Excel reads accents correctly.
  expect(body.charCodeAt(0)).toBe(65279);
  expect(body.slice(1).split("\r\n")[0]).toBe("Email,First name,Last name,What happened,When,Unsubscribed");
  expect(body.trim().split("\r\n")).toHaveLength(8);
  expect(body).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);

  expect((await page.request.get("/dashboard/campaigns/not-an-id/report")).status()).toBe(404);

  // "Send it again" opens the form with the same template and list already chosen.
  await page.getByRole("link", { name: "Send it again" }).click();
  await expect(page.getByLabel("Template")).toHaveValue(/[0-9a-f-]{36}/);
  await expect(page.getByLabel("Send to")).toHaveValue(/[0-9a-f-]{36}/);
  await expect(page.getByLabel("Send to").locator("option:checked")).toHaveText(/Garden members/);
});
