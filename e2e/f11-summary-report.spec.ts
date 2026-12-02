import { test, expect, Page } from "@playwright/test";
import { loginAs } from "./helpers.js";

// F-11 Supervisor Summary Report at phone and desktop widths (TEST-11-08, AC-11-07, NFR-11).
// Read-only: the journey creates no data.

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
}

test.describe("F-11 Summary report (TEST-11-08)", () => {
  test("supervisor opens the report from the dashboard at 1280 px and 375 px without horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAs(page, "supervisor1@cpms.test");
    await expect(page).toHaveURL(/\/supervisor$/);
    await page.getByRole("link", { name: "Summary report" }).click();
    await expect(page).toHaveURL(/\/supervisor\/report$/);

    // Desktop: table with the Team Alpha row and the Totals row.
    const table = page.getByRole("table", { name: /summary report/i });
    await expect(table).toBeVisible();
    await expect(table.getByRole("rowheader", { name: "Team Alpha" })).toBeVisible();
    await expect(table.getByRole("rowheader", { name: "Totals" })).toBeVisible();
    await expect(table.getByRole("columnheader", { name: "Average released grade" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Team Alpha" })).toBeHidden();
    await expectNoHorizontalScroll(page);

    // Phone: cards instead of the table.
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(table).toBeHidden();
    const alphaCard = page.getByRole("region", { name: "Team Alpha" });
    await expect(alphaCard).toBeVisible();
    await expect(alphaCard.getByText("Average released grade")).toBeVisible();
    await expect(page.getByRole("region", { name: "Totals" })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
