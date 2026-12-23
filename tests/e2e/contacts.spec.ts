import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "../support/accessible";

const csv = (text: string, name = "contacts.csv") => ({ name, mimeType: "text/csv", buffer: Buffer.from(text) });

async function startDemo(page: Page): Promise<void> {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Start the demo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Send your first campaign" })).toBeVisible();
  await page.getByRole("link", { name: "Contacts", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Contacts" })).toBeVisible();
}

async function openReview(page: Page, text: string): Promise<void> {
  await page.goto("/dashboard/contacts/import");
  await page.getByLabel("CSV file").setInputFiles(csv(text));
  await page.getByRole("button", { name: "Check contacts" }).click();
  await expect(page.getByRole("heading", { name: "Step 3 of 3" })).toBeVisible();
}

async function finishImport(page: Page, list: string): Promise<void> {
  await page.getByLabel("Add them to list").fill(list);
  await page.getByLabel("How did these people agree").selectOption("in_person");
  await page.getByRole("button", { name: /^Import \d+ contact/ }).click();
  await expect(page.getByRole("heading", { name: "Import finished" })).toBeVisible();
}

test.beforeEach(({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
});

test("visitors without a workspace are sent to the demo page", async ({ page, request }) => {
  for (const path of ["contacts", "contacts/import", "templates", "campaigns"]) {
    await page.goto(`/dashboard/${path}`);
    await expect(page).toHaveURL("/demo");
  }
  const download = await request.get("/dashboard/contacts/export", { maxRedirects: 0 });
  expect(download.status()).toBe(307);
});

test("the messy sample: explained, corrected, imported, and the blocked person stays off", async ({ page }) => {
  await startDemo(page);
  await expect(page.getByText("No email is sent")).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("link", { name: "Import contacts" }).click();
  await expectAccessible(page);
  await page.getByLabel("CSV file").setInputFiles("public/samples/messy-contacts.csv");
  await expect(page.getByRole("heading", { name: "Step 2 of 3" })).toBeFocused();
  await expect(page.getByLabel("Email address")).toHaveValue("2");
  await expectAccessible(page);
  await page.getByRole("button", { name: "Check contacts" }).click();

  const summary = page.getByRole("main").getByRole("status");
  await expect(summary).toHaveText(
    "4 ready, 2 look mistyped, 1 unsubscribed or blocked and will stay off, 1 has no email, 1 isn't a complete address, 1 is a repeat.",
  );
  await expectAccessible(page);

  await page.getByRole("button", { name: "Change to kavya.nair@example.com" }).click();
  await expect(summary).toContainText("5 ready, 1 looks mistyped");
  await expect(page.getByLabel("Add them to list")).toHaveValue("Spring volunteers");
  await finishImport(page, "Spring fair");
  await expect(page.getByText("4 new contacts added, 1 already saved.")).toBeVisible();

  await page.getByRole("link", { name: "See the list" }).click();
  await expect(page.getByRole("main").getByRole("status")).toHaveText("5 contacts found");
  await expect(page.getByText("kavya.nair@example.com", { exact: true })).toBeVisible();
  await expect(page.getByText("ivan.petrov@example.com")).toHaveCount(0);
});

test("stopping someone lasts through deleting and importing them again", async ({ page }) => {
  await startDemo(page);
  await page.getByRole("button", { name: "Stop emailing ben.hartley@example.com" }).click();
  await expectAccessible(page);
  await page.getByRole("dialog").getByRole("button", { name: "Stop emailing" }).click();
  await expect(page.getByText("Do not email: Stopped by you")).toBeVisible();

  await page.getByRole("button", { name: "Delete ben.hartley@example.com" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("ben.hartley@example.com")).toHaveCount(0);

  await openReview(page, "email\nben.hartley@example.com");
  await expect(page.getByText("0 ready, 1 unsubscribed or blocked and will stay off.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Import \d+/ })).toHaveCount(0);
});

test("real addresses are refused and never leave the browser", async ({ page }) => {
  await startDemo(page);
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.postData() ?? ""));
  await openReview(page, "email\nreal.person@gmail.com\nok@example.com");
  await expect(page.getByText("could belong to a real person")).toBeVisible();
  await finishImport(page, "Mixed");
  expect(sent.join("\n")).toContain("ok@example.com");
  expect(sent.join("\n")).not.toContain("real.person");
});

test("unreadable files get an explanation, and fixing the file works", async ({ page }) => {
  await startDemo(page);
  await page.goto("/dashboard/contacts/import");
  const input = page.getByLabel("CSV file");
  const alert = page.getByRole("main").getByRole("alert");
  await input.setInputFiles(csv(""));
  await expect(alert).toContainText("empty");
  await input.setInputFiles(csv("PK\u0003\u0004", "book.xlsx"));
  await expect(alert).toContainText("Excel workbook");
  await input.setInputFiles(csv("name\nAnn"));
  await page.getByRole("button", { name: "Check contacts" }).click();
  await expect(alert).toContainText("Choose the column");
});

test("a file chosen before the page has finished loading is not lost", async ({ page }) => {
  await startDemo(page);
  await page.route("**/*.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto("/dashboard/contacts/import", { waitUntil: "commit" });
  await page.getByLabel("CSV file").setInputFiles(csv("email\na@example.com"));
  await expect(page.getByRole("heading", { name: "Step 2 of 3" })).toBeVisible({ timeout: 15_000 });
});

test("markup in a name is shown as text", async ({ page }) => {
  await startDemo(page);
  await openReview(page, 'email,first name\nx@example.com,"<img src=x onerror=alert(1)>"');
  await finishImport(page, "<b>List</b>");
  await page.getByRole("link", { name: "See the list" }).click();
  await expect(page.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
  await expect(page.getByRole("main").locator("img, b")).toHaveCount(0);
});

test("long and unusual names fit on the page", async ({ page }) => {
  await startDemo(page);
  const long = "x".repeat(60);
  await openReview(page, `email,first name,last name\n${long}@example.com,${"W".repeat(100)},${"m".repeat(100)}\nb@example.com,محمد,👩‍🌾`);
  await finishImport(page, "L".repeat(100));
  await page.getByRole("link", { name: "See the list" }).click();
  await expect(page.getByText("محمد 👩‍🌾")).toBeVisible();
  await expectAccessible(page);
});

test("search, pages and export work with many contacts", async ({ page }) => {
  await startDemo(page);
  const rows = Array.from({ length: 120 }, (_, i) => `person${String(i).padStart(3, "0")}@example.com,=1+1`);
  await openReview(page, `email,first name\n${rows.join("\n")}`);
  await finishImport(page, "Many");
  await page.goto("/dashboard/contacts");
  await expect(page.getByText("Page 1 of 3")).toBeVisible();
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page.getByText("Page 2 of 3")).toBeVisible();

  await page.getByRole("searchbox", { name: "Search" }).fill("person01");
  await page.getByRole("button", { name: "Show" }).click();
  await expect(page.getByRole("main").getByRole("status")).toHaveText("10 contacts found");
  // Typing is enough, and the field keeps both its text and the cursor.
  await page.getByRole("searchbox", { name: "Search" }).fill("person011");
  await expect(page.getByRole("main").getByRole("status")).toHaveText("1 contact found");
  await expect(page.getByRole("searchbox", { name: "Search" })).toBeFocused();
  await page.getByRole("link", { name: "Clear" }).click();
  await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue("");
  await page.getByLabel("List").selectOption({ label: "Many (120)" });
  await expect(page.getByRole("main").getByRole("status")).toHaveText("120 contacts found");
  await page.goto("/dashboard/contacts?q=nobody&page=99&list=not-an-id");
  await expect(page.getByRole("heading", { name: "Nobody matches" })).toBeVisible();

  const response = await page.request.get("/dashboard/contacts/export");
  const body = await response.text();
  expect(body.trim().split("\r\n")).toHaveLength(129);
  expect(body).toContain("person000@example.com,'=1+1");
  expect(response.headers()["cache-control"]).toContain("no-store");
});

test("imports and exports past Supabase's 1,000-row limit lose nobody", async ({ page }) => {
  await startDemo(page);
  const rows = Array.from({ length: 1500 }, (_, i) => `p${i}@example.com`);
  await openReview(page, `email\n${rows.join("\n")}\nivan.petrov@example.com`);
  await expect(page.getByText("1500 ready, 1 unsubscribed or blocked")).toBeVisible();
  await finishImport(page, "Large");
  const body = await (await page.request.get("/dashboard/contacts/export")).text();
  expect(body.trim().split("\r\n")).toHaveLength(1 + 8 + 1500);
});

test("the sample list can be tried with one click, or dropped in", async ({ page }) => {
  await startDemo(page);
  await page.goto("/dashboard/contacts/import");
  await page.getByRole("button", { name: "Try the messy list" }).click();
  await expect(page.getByRole("heading", { name: /Step 2 of 3/ })).toBeFocused();
  await expect(page.getByText("messy-contacts.csv has 10 rows")).toBeVisible();

  await page.getByRole("button", { name: "Choose another file" }).click();
  const file = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(["email\ndropped@example.com"], "dropped.csv", { type: "text/csv" }));
    return data;
  });
  await page.getByLabel("CSV file").dispatchEvent("drop", { dataTransfer: file });
  await expect(page.getByText("dropped.csv has 1 row")).toBeVisible();
});

test("two guests cannot see each other's contacts", async ({ browser }) => {
  const [one, two] = await Promise.all([browser.newContext(), browser.newContext()]);
  const [first, second] = [await one.newPage(), await two.newPage()];
  await startDemo(first);
  await openReview(first, "email\nsecret@example.com");
  await finishImport(first, "Private");
  await first.getByRole("link", { name: "See the list" }).click();
  await expect(first.getByText("secret@example.com", { exact: true })).toBeVisible();

  await startDemo(second);
  await second.goto(first.url());
  await expect(second.getByText("Nobody matches")).toBeVisible();
  expect(await (await second.request.get("/dashboard/contacts/export")).text()).not.toContain("secret@");
  await Promise.all([one.close(), two.close()]);
});

test("a guest whose workspace expired mid-import is sent back and can start again", async ({ page, request }) => {
  await startDemo(page);
  const marker = `stale-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await openReview(page, `email\n${marker}`);
  await finishImport(page, "Old");
  await page.getByRole("button", { name: "Import another file" }).click();
  await page.getByLabel("CSV file").setInputFiles(csv("email\nnew@example.com"));
  expect((await request.post("http://localhost:54321/test/expire", { data: { email: marker } })).ok()).toBe(true);

  await page.getByRole("button", { name: "Check contacts" }).click();
  await expect(page).toHaveURL("/demo");
  await page.getByRole("button", { name: "Start the demo" }).click();
  await page.getByRole("link", { name: "See the contacts" }).first().click();
  await expect(page.getByRole("main").getByRole("status")).toHaveText("8 contacts");
});

test("presenters can sign in, and a wrong password says nothing about who has an account", async ({ page }) => {
  await page.goto("/login");
  await expectAccessible(page);
  await page.getByLabel("Email address").fill("presenter@example.com");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("don't match an account");
  await page.getByLabel("Email address").fill("presenter@example.com");
  await page.getByLabel("Password").fill("correct-horse");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/dashboard");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/dashboard/contacts");
  await expect(page).toHaveURL("/demo");
});

test("importing into the list that's already there counts as done on the start page", async ({ page }) => {
  await startDemo(page);
  await openReview(page, "email\nnew.person@example.com");
  await finishImport(page, "Garden members");
  await page.getByRole("link", { name: "Start", exact: true }).click();
  await expect(page.getByText("2 of 5 done")).toBeVisible();
  await expect(page.getByText("Next: write an email")).toBeVisible();
});

test("a very long address doesn't push the column step sideways", async ({ page }) => {
  await startDemo(page);
  await page.goto("/dashboard/contacts/import");
  await page.getByLabel("CSV file").setInputFiles(csv(`email\n${"long.".repeat(20)}name@department.example.com`));
  await expect(page.getByText("For example: long.")).toBeVisible();
  await expectAccessible(page);
});
