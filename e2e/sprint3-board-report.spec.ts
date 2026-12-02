import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { DEMO_PASSWORD, loginAs, logout } from "./helpers.js";

// F-10 Progress Board responsive E2E check (AC-10-07, TEST-10-08, NFR-11).
// Self-contained: creates its own milestones via the API (there is no DELETE /api/milestones route in CPMS,
// matching e2e/f08-grade-double-click.spec.ts) so the spec passes alone on a freshly seeded database.

async function assertNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
}

async function seedBoardMilestones(request: APIRequestContext) {
  const loginRes = await request.post("/api/auth/login", {
    data: { email: "supervisor1@cpms.test", password: DEMO_PASSWORD },
  });
  expect(loginRes.status()).toBe(200);
  const { token } = (await loginRes.json()) as { token: string };
  const headers = { Authorization: `Bearer ${token}` };

  const teamsRes = await request.get("/api/teams", { headers });
  expect(teamsRes.status()).toBe(200);
  const { teams } = (await teamsRes.json()) as { teams: { id: number; name: string }[] };
  const alpha = teams.find((t) => t.name === "Team Alpha");
  const beta = teams.find((t) => t.name === "Team Beta");
  expect(alpha).toBeDefined();
  expect(beta).toBeDefined();

  const ts = Date.now();
  const baseMs = ts + 7 * 24 * 60 * 60 * 1000;
  const titles = [
    `F10-E2E-${ts} Milestone 1`,
    `F10-E2E-${ts} Milestone 2`,
    `F10-E2E-${ts} Milestone 3`,
    `F10-E2E-${ts} Milestone 4`,
    `F10-E2E-${ts} Milestone 5`,
    `F10-E2E-${ts}-${"W".repeat(70)}`,
  ];

  for (let i = 0; i < titles.length; i += 1) {
    const deadline = new Date(baseMs + i * 24 * 60 * 60 * 1000).toISOString();
    const res = await request.post("/api/milestones", {
      headers,
      data: {
        teamIds: [alpha!.id, beta!.id],
        title: titles[i],
        deadline,
      },
    });
    expect(res.status()).toBe(201);
  }
}

test.describe("F-10 Progress Board Responsive Layout (TEST-10-08)", () => {
  test.beforeAll(async ({ request }) => {
    await seedBoardMilestones(request);
  });

  test("TEST-10-08: student and supervisor boards have no horizontal page scrolling at 375x812 and 1280x800 and keep Team column readable", async ({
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

    // Desktop 1280x800: table visible, no horizontal page scroll, Team row header does not collapse
    await page.setViewportSize({ width: 1280, height: 800 });
    await assertNoHorizontalOverflow(page);
    await expect(page.locator(".board-desktop table")).toBeVisible();
    await expect(page.locator(".board-mobile")).toBeHidden();
    await expect(page.locator(".board-desktop .badge").first()).toBeVisible();

    const teamHeaderBox = await page.locator('.board-desktop tbody th[scope="row"]').first().boundingBox();
    expect(teamHeaderBox).not.toBeNull();
    expect(teamHeaderBox!.width).toBeGreaterThanOrEqual(80);
  });
});
