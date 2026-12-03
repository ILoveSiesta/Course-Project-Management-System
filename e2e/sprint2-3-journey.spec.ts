import { test, expect, type Locator, type Page } from "@playwright/test";
import { loginAs, logout, toLocalDatetimeInputValue } from "./helpers.js";
import { deleteMilestonesByTitlePrefix } from "./db-cleanup.js";
import { formatDeadline } from "../client/src/format.js";

// TEST-E2E-03: one browser journey through the Sprint 2 and 3 screens (F-05..F-12), closing TD-01 (#117).
// Specification: docs/sprints/sprint-3/E2E-cross-sprint-journey.md (AC-E2E-05..07).

const DAY = 24 * 60 * 60 * 1000;
const PREFIX = `E2E-J ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const TITLE = `${PREFIX} Design review`;

// A deadline `days` from now, on a whole minute (datetime-local has minute precision).
function deadlineIn(days: number): { input: string; shown: string } {
  const d = new Date(Date.now() + days * DAY);
  d.setSeconds(0, 0);
  return { input: toLocalDatetimeInputValue(d), shown: formatDeadline(d.toISOString()) };
}

interface ReportRow {
  milestones: number;
  notSubmitted: number;
  reviewed: number;
  released: number;
}

// Columns after the team name: Milestones, Not submitted, Overdue, Submitted, Submitted late, Reviewed,
// Late submissions, Average released grade ("77.5 (2 released)").
async function reportRow(page: Page, team: string): Promise<ReportRow> {
  await page.goto("/supervisor/report");
  const table = page.getByRole("table", { name: /summary report/i });
  const row = table.locator("tbody tr").filter({ has: page.getByRole("rowheader", { name: team, exact: true }) });
  await expect(row).toHaveCount(1);
  const cells = await row.locator("td").allTextContents();
  const released = /\((\d+) released\)/.exec(cells[7]);
  expect(released, `released grades of ${team}`).not.toBeNull();
  return {
    milestones: Number(cells[0]),
    notSubmitted: Number(cells[1]),
    reviewed: Number(cells[5]),
    released: Number(released![1]),
  };
}

async function openTeam(page: Page, team: string) {
  await page.goto("/supervisor");
  await page.locator(".card").filter({ hasText: team }).getByRole("link", { name: "Open team" }).click();
  // The dashboard card has the same heading text, so wait for the team page's URL first.
  await expect(page).toHaveURL(/\/supervisor\/teams\/\d+$/);
  await expect(page.getByRole("heading", { name: "New milestone" })).toBeVisible();
  await expect(page.getByRole("heading", { name: team, exact: true })).toBeVisible();
}

function milestoneItem(page: Page): Locator {
  return page.locator(".milestone-list li").filter({ hasText: TITLE });
}

// Opens the milestone from the team page and waits until its own page is shown (not the team list).
async function openMilestoneFromTeam(page: Page): Promise<number> {
  await milestoneItem(page).getByRole("link", { name: TITLE }).click();
  await expect(page).toHaveURL(/\/supervisor\/milestones\/\d+$/);
  await expect(page.getByRole("heading", { level: 2, name: TITLE })).toBeVisible();
  return Number(/\/milestones\/(\d+)$/.exec(page.url())![1]);
}

test.describe("Sprint 2–3 cross-sprint journey (TEST-E2E-03)", () => {
  test.afterAll(async () => {
    // AC-E2E-07: runs after a failed test too; removes only this run's milestones (unique prefix).
    const removed = await deleteMilestonesByTitlePrefix(PREFIX);
    console.log(`TEST-E2E-03 clean-up: removed ${removed} milestone(s) with prefix "${PREFIX}"`);
  });

  test("supervisor and student go through F-05..F-12 and every screen shows the persisted result", async ({ page }) => {
    test.setTimeout(180_000);
    // A rare "Cannot reach the server" (fetch rejected) was seen once in ~70 runs, as in TEST-13-15 (#117):
    // log every failed request so a recurrence shows which call failed and why.
    page.on("requestfailed", (r) => console.log(`requestfailed ${r.method()} ${r.url()} ${r.failure()?.errorText}`));
    const first = deadlineIn(7);
    const earlier = deadlineIn(5);
    const later = deadlineIn(10);

    // 1. Report baseline (F-11)
    await loginAs(page, "supervisor1@cpms.test");
    const alphaBefore = await reportRow(page, "Team Alpha");
    const betaBefore = await reportRow(page, "Team Beta");

    // 2. One milestone for Team Alpha and Team Beta (F-06)
    await openTeam(page, "Team Alpha");
    await page.getByRole("group", { name: "Teams" }).getByLabel("Team Beta").check();
    await page.getByLabel("Title").fill(TITLE);
    await page.getByLabel("Description").fill("Cross-sprint E2E journey (#117)");
    await page.getByLabel("Deadline").fill(first.input);
    await page.getByRole("button", { name: "Create milestone" }).click();
    await expect(page.getByRole("status")).toHaveText("Milestone created for 2 teams: Team Alpha, Team Beta");
    await expect(milestoneItem(page)).toContainText("Not submitted");

    await openTeam(page, "Team Beta");
    await expect(milestoneItem(page)).toBeVisible();
    const betaId = await openMilestoneFromTeam(page);

    // 3. Deadline can only be extended (F-05, BR-13)
    await openTeam(page, "Team Alpha");
    const alphaId = await openMilestoneFromTeam(page);
    expect(alphaId).not.toBe(betaId);
    const due = page.locator("section.card").filter({ has: page.getByRole("heading", { level: 2, name: TITLE }) }).locator(".milestone-meta");
    await expect(due).toHaveText(`Due: ${first.shown}`);

    await page.getByRole("button", { name: "Edit milestone" }).click();
    const edit = page.getByRole("form", { name: "Edit milestone" });
    await edit.getByLabel("Deadline").fill(earlier.input);
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(edit.getByRole("alert")).toHaveText("The deadline can only be extended, not moved earlier");
    await expect(due).toHaveText(`Due: ${first.shown}`);

    await edit.getByLabel("Deadline").fill(later.input);
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(edit).toBeHidden();
    await expect(due).toHaveText(`Due: ${later.shown}`);
    await page.reload();
    await expect(due).toHaveText(`Due: ${later.shown}`);
    await logout(page);

    // 4. Student submits two versions (F-03, F-09); no grade yet (BR-11)
    await loginAs(page, "student1@cpms.test");
    await expect(milestoneItem(page)).toContainText("Not submitted");
    await milestoneItem(page).getByRole("link", { name: TITLE }).click();
    await expect(page).toHaveURL(new RegExp(`/student/milestones/${alphaId}$`));
    await expect(page.getByText(`Due: ${later.shown}`)).toBeVisible();
    for (const version of [1, 2]) {
      await page.getByLabel("Submission title").fill(`${PREFIX} v${version}`);
      await page.getByLabel("Link").fill(`https://example.com/e2e-j/v${version}`);
      await page.getByRole("button", { name: "Submit work" }).click();
      await expect(page.locator(".submission-item").filter({ hasText: `Version ${version}: ${PREFIX} v${version}` })).toBeVisible();
    }
    await expect(page.locator(".submission-item")).toHaveCount(2);
    await expect(page.getByRole("region", { name: "Grade" })).toContainText("Grade not released");

    // 5. Revision history (F-07)
    await page.getByRole("link", { name: "View revision history" }).click();
    await expect(page.getByText("Total versions: 2 / 3")).toBeVisible();
    const history = page.getByRole("list", { name: "Revision history" }).locator(":scope > li");
    await expect(history.first()).toContainText(`Version 2: ${PREFIX} v2`);
    await expect(history.first()).toContainText("Latest");
    await expect(history.nth(1)).not.toContainText("Latest");
    await page.getByRole("button", { name: "Oldest first" }).click();
    await expect(history.first()).toContainText(`Version 1: ${PREFIX} v1`);

    await page.goto("/student");
    await expect(milestoneItem(page)).toContainText("Submitted");
    await expect(milestoneItem(page)).not.toContainText("Not submitted");
    await logout(page);

    // 6. Feedback on version 2, grade saved, then released (F-04, F-08)
    await loginAs(page, "supervisor1@cpms.test");
    await page.goto(`/supervisor/milestones/${alphaId}`);
    const v2 = page.locator(".submission-item").filter({ hasText: `Version 2: ${PREFIX} v2` });
    await v2.getByLabel("Feedback for version 2").fill("Clear design; add the deployment view.");
    await v2.getByRole("button", { name: "Add feedback" }).click();
    await expect(v2.getByText("Clear design; add the deployment view.")).toBeVisible();

    const grade = page.getByRole("region", { name: "Grade" });
    await grade.getByLabel("Score").fill("85");
    await expect(grade.getByLabel("Graded version")).toHaveValue("2");
    await grade.getByRole("button", { name: "Save grade" }).click();
    await expect(grade).toContainText("85 / 100 (graded on Version 2)");
    await expect(grade).toContainText("Not released");
    await logout(page);

    // BR-11: a saved but unreleased grade is still hidden from the student.
    await loginAs(page, "student1@cpms.test");
    await page.goto(`/student/milestones/${alphaId}`);
    await expect(page.getByRole("region", { name: "Grade" })).toContainText("Grade not released");
    await expect(page.getByRole("region", { name: "Grade" })).not.toContainText("85");
    // The API itself sends no grade to the student before the release (the page alone could hide it).
    const studentGrade = await page.evaluate(async (id) => {
      const res = await fetch(`/api/milestones/${id}/grade`, {
        headers: { Authorization: `Bearer ${sessionStorage.getItem("cpms_token")}` },
      });
      return { status: res.status, body: await res.json() };
    }, alphaId);
    expect(studentGrade.status).toBe(200);
    expect(studentGrade.body.released).toBe(false);
    expect(studentGrade.body.grade ?? null).toBeNull();
    await logout(page);

    await loginAs(page, "supervisor1@cpms.test");
    await page.goto(`/supervisor/milestones/${alphaId}`);
    await grade.getByRole("button", { name: "Release grade" }).click();
    await expect(grade).toContainText("Released:");
    await expect(grade.getByRole("button", { name: "Save grade" })).toHaveCount(0);
    await page.reload();
    await expect(grade).toContainText("Released:");
    await expect(grade.getByLabel("Score")).toHaveCount(0);
    await logout(page);

    // 7. Student sees the released grade and the status Reviewed (F-08, F-09)
    await loginAs(page, "student1@cpms.test");
    await expect(milestoneItem(page)).toContainText("Reviewed");
    await milestoneItem(page).getByRole("link", { name: TITLE }).click();
    await expect(page.getByRole("region", { name: "Grade" })).toContainText("85 / 100 (graded on Version 2)");
    await expect(page.getByText("Clear design; add the deployment view.")).toBeVisible();
    await logout(page);

    // 8. Progress board (F-10)
    await loginAs(page, "supervisor1@cpms.test");
    await page.getByRole("link", { name: "Progress board" }).click();
    const board = page.locator(".board-desktop");
    await expect(board.locator(`a[href="/supervisor/milestones/${alphaId}"]`)).toHaveText("Reviewed");
    await expect(board.locator(`a[href="/supervisor/milestones/${betaId}"]`)).toHaveText("Not submitted");

    // 9. Summary report against the baseline (F-11)
    const alphaAfter = await reportRow(page, "Team Alpha");
    const betaAfter = await reportRow(page, "Team Beta");
    expect(alphaAfter).toEqual({
      milestones: alphaBefore.milestones + 1,
      notSubmitted: alphaBefore.notSubmitted,
      reviewed: alphaBefore.reviewed + 1,
      released: alphaBefore.released + 1,
    });
    expect(betaAfter).toEqual({
      milestones: betaBefore.milestones + 1,
      notSubmitted: betaBefore.notSubmitted + 1,
      reviewed: betaBefore.reviewed,
      released: betaBefore.released,
    });

    // 10. Submission filter (F-12)
    await page.goto("/supervisor");
    await page.getByRole("link", { name: "Submissions" }).click();
    // Wait for the page: the dashboard has a "Team name" field that a loose label match would find.
    await expect(page.getByRole("heading", { name: "Submissions" })).toBeVisible();
    const teamFilter = page.getByLabel("Team", { exact: true });
    const milestoneFilter = page.getByLabel("Milestone", { exact: true });
    const statusFilter = page.getByLabel("Status", { exact: true });
    await teamFilter.selectOption({ label: "Team Alpha" });
    await expect(milestoneFilter.locator("option", { hasText: TITLE })).toHaveCount(1);
    await milestoneFilter.selectOption({ label: TITLE });
    await expect(page).toHaveURL(new RegExp(`milestoneId=${alphaId}`));
    const cards = page.getByRole("list", { name: "Submissions" }).getByRole("listitem");
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0)).toContainText(`${PREFIX} v2`);
    await expect(cards.nth(0)).toContainText("Latest");
    await expect(cards.nth(0).locator(".badge-success")).toHaveText("Reviewed");
    await expect(cards.nth(0)).toContainText("Feedback: 1");
    await expect(cards.nth(1)).toContainText(`${PREFIX} v1`);
    await expect(cards.nth(1)).not.toContainText("Latest");
    await expect(cards.nth(1)).toContainText("Feedback: 0");

    await statusFilter.selectOption("Reviewed");
    await expect(page).toHaveURL(/status=Reviewed/);
    await expect(cards).toHaveCount(1);
    await expect(cards.nth(0)).toContainText(`${PREFIX} v2`);
    await page.reload();
    await expect(statusFilter).toHaveValue("Reviewed");
    await expect(milestoneFilter).toHaveValue(String(alphaId));
    await expect(cards).toHaveCount(1);
    await logout(page);
  });
});
