import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Fails if the page breaks WCAG 2.2 AA or scrolls sideways. */
export async function expectAccessible(page: Page): Promise<void> {
  // Right after moving to a new page, its title and colors are still changing for a moment.
  // Trying again for a few seconds judges the settled page. A real problem never goes away, so it still fails.
  await expect(async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations).toEqual([]);
  }).toPass({ timeout: 5_000 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}
