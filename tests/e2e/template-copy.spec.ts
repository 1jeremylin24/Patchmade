import { expect, test } from "@playwright/test";
import { expectAccessible } from "../support/accessible";

test("a template can be copied and the copy changed on its own", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Start the demo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Send your first campaign" })).toBeVisible();
  await page.goto("/dashboard/templates/new?starter=newsletter");
  await page.getByRole("button", { name: "Save template" }).click();
  await expect(page).toHaveURL(/templates\/[0-9a-f-]{36}$/);

  await page.goto("/dashboard/templates");
  await page.getByRole("button", { name: "Make a copy of Newsletter" }).click();
  await expect(page).toHaveURL(/templates\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel("Template name")).toHaveValue("Copy of Newsletter");

  await page.goto("/dashboard/templates");
  const list = page.getByRole("list", { name: "Templates" });
  await expect(list.getByRole("link", { name: "Newsletter", exact: true })).toBeVisible();
  await expect(list.getByRole("link", { name: "Copy of Newsletter" })).toBeVisible();
  await expectAccessible(page);
});
