import { test, expect, type Page } from "@playwright/test";
import { loginAs, logout } from "./helpers.js";

// F-10 Progress Board responsive E2E check (AC-10-07, TEST-10-08, NFR-11).

async function assertNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
}

test.describe("F-10 Progress Board Responsive Layout (TEST-10-08)", () => {
  test("TEST-10-08: student and supervisor boards have no horizontal page scrolling at 375x812 and 1280x800", async ({
    page,
  }) => {
    const viewports = [
      { width: 375, height: 812 },
      { width: 1280, height: 800 },
    ];

    // Student board
    await loginAs(page, "student1@cpms.test");
    await page.getByRole("link", { name: "Progress board" }).click();
    await expect(page).toHaveURL(/\/student\/board$/);
    await expect(page.getByRole("heading", { name: "Progress board" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Not submitted/ })).toBeVisible();

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await assertNoHorizontalOverflow(page);
      await expect(page.locator(".board-group .badge").first()).toBeVisible();
    }
    await logout(page);

    // Supervisor board
    await loginAs(page, "supervisor1@cpms.test");
    await page.getByRole("link", { name: "Progress board" }).click();
    await expect(page).toHaveURL(/\/supervisor\/board$/);
    await expect(page.getByRole("heading", { name: "Progress board" })).toBeVisible();

    // Narrow 375x812: card layout replaces table, no horizontal page scroll
    await page.setViewportSize({ width: 375, height: 812 });
    await assertNoHorizontalOverflow(page);
    await expect(page.locator(".board-mobile")).toBeVisible();
    await expect(page.locator(".board-desktop")).toBeHidden();
    await expect(page.locator(".board-mobile .badge").first()).toBeVisible();

    // Desktop 1280x800: table visible, no horizontal page scroll
    await page.setViewportSize({ width: 1280, height: 800 });
    await assertNoHorizontalOverflow(page);
    await expect(page.locator(".board-desktop table")).toBeVisible();
    await expect(page.locator(".board-mobile")).toBeHidden();
    await expect(page.locator(".board-desktop .badge").first()).toBeVisible();
  });
});
