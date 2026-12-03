import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { DEMO_PASSWORD, loginAs } from "./helpers.js";

// F-12 Submission filtering at phone and desktop widths (TEST-12-08, AC-12-08, NFR-11).
// Self-contained: creates one Team Alpha milestone and one version through the API (CPMS has no delete route
// for milestones or submissions, as in e2e/sprint3-board-report.spec.ts), so it passes alone on a new database.

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
}

async function tokenFor(request: APIRequestContext, email: string): Promise<string> {
  const res = await request.post("/api/auth/login", { data: { email, password: DEMO_PASSWORD } });
  expect(res.status()).toBe(200);
  return ((await res.json()) as { token: string }).token;
}

// A long word without spaces checks that the card breaks it instead of widening the page (#54).
const versionTitle = `F12-E2E-${Date.now()}-${"W".repeat(80)}`;
let alphaId = 0;

async function createVersion(request: APIRequestContext) {
  const supervisor = { Authorization: `Bearer ${await tokenFor(request, "supervisor1@cpms.test")}` };
  const teamsRes = await request.get("/api/teams", { headers: supervisor });
  expect(teamsRes.status()).toBe(200);
  const { teams } = (await teamsRes.json()) as { teams: { id: number; name: string }[] };
  alphaId = teams.find((t) => t.name === "Team Alpha")!.id;

  const milestoneRes = await request.post(`/api/teams/${alphaId}/milestones`, {
    headers: supervisor,
    data: { title: `F12-E2E milestone ${Date.now()}`, deadline: new Date(Date.now() + 7 * 86_400_000).toISOString() },
  });
  expect(milestoneRes.status()).toBe(201);
  const { milestone } = (await milestoneRes.json()) as { milestone: { id: number } };

  const student = { Authorization: `Bearer ${await tokenFor(request, "student1@cpms.test")}` };
  const submitRes = await request.post(`/api/milestones/${milestone.id}/submissions`, {
    headers: student,
    data: { title: versionTitle, link: "https://example.com/f12-e2e" },
  });
  expect(submitRes.status()).toBe(201);
}

test.describe("F-12 Submission filtering (TEST-12-08)", () => {
  test.beforeAll(async ({ request }) => {
    await createVersion(request);
  });

  test("TEST-12-08: supervisor filters by team at 1280 px and 375 px without horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAs(page, "supervisor1@cpms.test");
    await page.getByRole("link", { name: "Submissions" }).click();
    await expect(page).toHaveURL(/\/supervisor\/submissions$/);
    await expect(page.getByRole("heading", { name: "Submissions" })).toBeVisible();

    await page.getByLabel("Team").selectOption({ label: "Team Alpha" });
    await expect(page).toHaveURL(new RegExp(`\\?teamId=${alphaId}$`));
    await expect(page.getByLabel("Milestone")).toBeEnabled();

    const list = page.getByRole("list", { name: "Submissions" });
    const card = list.getByRole("listitem").filter({ hasText: versionTitle });
    await expect(card).toBeVisible();
    await expect(card.getByText("Team Alpha")).toBeVisible();
    // Every card in the filtered list belongs to Team Alpha.
    const teamNames = await list.locator(".submission-row-team").allTextContents();
    expect(teamNames.length).toBeGreaterThan(0);
    expect(new Set(teamNames)).toEqual(new Set(["Team Alpha"]));
    await expectNoHorizontalScroll(page);

    // Reload keeps the filter (URL query string).
    await page.reload();
    await expect(page.getByLabel("Team")).toHaveValue(String(alphaId));
    await expect(card).toBeVisible();

    await page.setViewportSize({ width: 375, height: 812 });
    await expect(card).toBeVisible();
    await expect(page.getByLabel("Status")).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
});
