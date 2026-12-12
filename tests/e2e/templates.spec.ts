import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { renderEmail, STARTERS } from "../../lib/email";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function openStarter(page: Page, name: string): Promise<void> {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Start the demo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Contacts" })).toBeVisible();
  await page.getByRole("link", { name: "Templates" }).click();
  await expect(page.getByText("No templates yet")).toBeVisible();
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.getByLabel("Template name")).toBeVisible();
}

async function expectAccessible(page: Page): Promise<void> {
  await expect(page).toHaveTitle(/./); // it can arrive a moment after the page
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(violations).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

const preview = (page: Page) => page.frameLocator('iframe[title="Preview of the email"]');

test("write, preview, save, reopen and delete a template", async ({ page }) => {
  await openStarter(page, "Newsletter");
  await expectAccessible(page);
  await expect(preview(page).getByText("Hi Ben,")).toBeVisible();
  await page.getByLabel("Reader").selectOption("nameless");
  await expect(preview(page).getByText("Hi there,")).toBeVisible();
  await expect(preview(page).getByRole("link", { name: "Unsubscribe" })).toBeVisible();
  await page.getByLabel("Show as").selectOption("text");
  await expect(page.getByLabel("Plain text version")).toContainText("100 Example Street");

  await page.getByLabel("Template name").fill("My news");
  await page.getByRole("button", { name: "Save template" }).click();
  await expect(page).toHaveURL(/\/dashboard\/templates\/[0-9a-f-]{36}$/);
  await page.reload();
  await expect(page.getByLabel("Template name")).toHaveValue("My news");

  await page.getByLabel("Subject", { exact: true }).fill("Changed");
  await expect(page.getByText("Not saved yet")).toBeVisible();
  await page.getByRole("button", { name: "Save template" }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Back to templates" }).click();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Delete My news" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No templates yet")).toBeVisible();
});

test("leaving with unsaved changes asks first", async ({ page }) => {
  await openStarter(page, "Newsletter");
  await page.getByLabel("Subject", { exact: true }).fill("Not saved");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("link", { name: "Back to templates" }).click();
  await expect(page.getByLabel("Subject", { exact: true })).toHaveValue("Not saved");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("link", { name: "Back to templates" }).click();
  await expect(page).toHaveURL("/dashboard/templates");
});

test("blocks can be added, moved and removed with the keyboard alone", async ({ page }) => {
  await openStarter(page, "Blank");
  const group = page.getByRole("group", { name: "Add a block" });
  await group.getByRole("button", { name: "Heading" }).press("Enter");
  await expect(page.getByRole("group", { name: "1. Heading" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.type("First");
  await group.getByRole("button", { name: "Divider" }).press("Enter");
  await expect(page.getByRole("group", { name: "2. Divider" })).toBeFocused();

  const up = page.getByRole("button", { name: "Move block 2 up" });
  await up.press("Enter");
  await expect(page.getByRole("group", { name: "1. Divider" })).toBeVisible();
  await expect(page.getByText("Divider moved to position 1 of 2.")).toBeAttached();
  await expect(page.getByRole("button", { name: "Move block 1 up" })).toBeFocused();
  await page.getByRole("button", { name: "Remove block 1" }).press("Enter");
  await expect(page.getByRole("group", { name: "1. Heading" })).toBeFocused();
  await expect(page.getByLabel("Heading text")).toHaveValue("First");
});

test("mistakes are explained and markup stays text", async ({ page }) => {
  await openStarter(page, "Blank");
  await page.getByRole("button", { name: "Image", exact: true }).click();
  await expect(page.getByText("Block 1 needs a description")).toBeVisible();
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await page.getByLabel("Text", { exact: true }).fill("<script>alert(1)</script> {{first_name}}");
  await expect(page.getByText("with no fallback")).toBeVisible();
  await expect(preview(page).getByText("<script>alert(1)</script>")).toBeVisible();
  await expectAccessible(page);
});

test("a template address from another workspace shows Not found", async ({ page }) => {
  await openStarter(page, "Blank");
  for (const id of ["00000000-0000-4000-8000-000000000000", "nonsense"]) {
    await page.goto(`/dashboard/templates/${id}`);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  }
});

for (const [key, starter] of Object.entries(STARTERS)) {
  test(`the ${key} starter makes an accessible email that fits a phone`, async ({ page }) => {
    const { html } = renderEmail(
      starter,
      { name: "Riverside Community Garden", postal_address: "100 Example Street" },
      { email: "a@example.com", first_name: "W".repeat(100), last_name: "" },
      "https://patchmade.app/u/x",
    );
    await page.setContent(html);
    await expectAccessible(page);
  });
}
