import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { DEMO_PASSWORD, loginAs } from "./helpers.js";
import { deleteMilestonesByTitlePrefix } from "./db-cleanup.js";

// TEST-10-09 (AC-10-08, F-10 contract v0.6): the scrolled supervisor matrix (defect #133, partner UAT of v1.0.0).
// Seeds its own data through the API; its milestones are removed afterwards (the team stays: CPMS has no team
// delete, as in e2e/f13-team-management.spec.ts).

const PREFIX = `F10-SCROLL ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const LONG_TITLE = `${PREFIX}-`.padEnd(120, "a");
const EMPTY_TEAM = `${PREFIX} Empty`;
const DAY = 24 * 60 * 60 * 1000;

async function seed(request: APIRequestContext) {
  const login = await request.post("/api/auth/login", {
    data: { email: "supervisor1@cpms.test", password: DEMO_PASSWORD },
  });
  expect(login.status()).toBe(200);
  const { token } = (await login.json()) as { token: string };
  const headers = { Authorization: `Bearer ${token}` };

  const teamsRes = await request.get("/api/teams", { headers });
  expect(teamsRes.status()).toBe(200);
  const { teams } = (await teamsRes.json()) as { teams: { id: number; name: string }[] };
  const alpha = teams.find((t) => t.name === "Team Alpha");
  expect(alpha).toBeDefined();

  const titles = [LONG_TITLE, ...Array.from({ length: 7 }, (_, i) => `${PREFIX} M${i + 1}`)];
  for (let i = 0; i < titles.length; i += 1) {
    const res = await request.post(`/api/teams/${alpha!.id}/milestones`, {
      headers,
      data: { title: titles[i], deadline: new Date(Date.now() + (3 + i) * DAY).toISOString() },
    });
    expect(res.status()).toBe(201);
  }
  const team = await request.post("/api/teams", { headers, data: { name: EMPTY_TEAM } });
  expect(team.status()).toBe(201);
}

// The element drawn at a point, and which table column (0 = sticky Team column) it belongs to, if any.
async function hitColumn(page: Page, x: number, y: number) {
  return page.evaluate(
    ([px, py]) => {
      const el = document.elementFromPoint(px, py);
      const cell = el?.closest("th, td") as HTMLTableCellElement | null;
      return { tag: el?.tagName ?? null, column: cell ? cell.cellIndex : null, text: (cell?.textContent ?? "").slice(0, 40) };
    },
    [x, y]
  );
}

test.describe("F-10 scrolled supervisor matrix (TEST-10-09, #133)", () => {
  test.beforeAll(async ({ request }) => {
    await seed(request);
  });

  test.afterAll(async () => {
    await deleteMilestonesByTitlePrefix(PREFIX);
  });

  test("TEST-10-09: nothing is drawn left of the sticky Team column, headers stay short, the empty team stays labelled", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await loginAs(page, "supervisor1@cpms.test");
    await page.goto("/supervisor/board");
    const table = page.locator(".board-desktop table");
    await expect(table.locator("thead th").filter({ hasText: LONG_TITLE })).toHaveCount(1);

    // The scrolling area is the nearest ancestor of the table that scrolls sideways.
    const scroller = await table.evaluateHandle((t) => {
      let el: HTMLElement | null = t.parentElement;
      while (el && !(el.scrollWidth > el.clientWidth && getComputedStyle(el).overflowX !== "visible")) el = el.parentElement;
      return el;
    });
    const area = await scroller.evaluate((el) => {
      if (!el) return null;
      el.scrollLeft = 300;
      const r = el.getBoundingClientRect();
      return { left: r.left + el.clientLeft, top: r.top, scrollLeft: el.scrollLeft };
    });
    expect(area, "the matrix must scroll sideways with 8 extra columns at 1280 px").not.toBeNull();
    expect(area!.scrollLeft).toBeGreaterThan(0);

    // 1. Just inside the left edge of the scrolling area only the sticky first column may be drawn,
    //    on the header row and on a body row.
    const headerRow = await table.locator("thead tr").boundingBox();
    const alphaRow = await table.locator("tbody tr").filter({ hasText: "Team Alpha" }).boundingBox();
    for (const [label, box] of [["header", headerRow], ["Team Alpha row", alphaRow]] as const) {
      const hit = await hitColumn(page, area!.left + 3, box!.y + Math.min(20, box!.height / 2));
      expect.soft(hit.column === null || hit.column === 0, `${label}: column ${hit.column} ("${hit.text}") drawn left of the Team column`).toBe(true);
    }

    // 2. The header row stays short (3 title lines at most) while the cell keeps the full title.
    expect.soft(headerRow!.height, "header row height (px)").toBeLessThanOrEqual(110);
    const longHeader = table.locator("thead th").filter({ hasText: LONG_TITLE });
    await expect.soft(longHeader).toHaveText(LONG_TITLE);
    await expect.soft(longHeader).toHaveAttribute("title", LONG_TITLE);

    // 3. The team without milestones still shows its note, uncovered, while the table is scrolled.
    const emptyRow = table.locator("tbody tr").filter({ hasText: EMPTY_TEAM });
    const note = emptyRow.getByText("No milestones yet");
    await expect.soft(note).toBeVisible();
    // Both ends of the text must be drawn by the note's own cell (not covered by the sticky column, not clipped).
    const uncovered = await note
      .evaluate((n) => {
        const cell = n.closest("th, td");
        const r = n.getBoundingClientRect();
        const y = r.top + r.height / 2;
        return [r.left + 2, r.right - 2].every((x) => {
          const e = document.elementFromPoint(x, y);
          return !!e && !!cell && cell.contains(e);
        });
      }, undefined, { timeout: 2000 })
      .catch(() => false);
    expect.soft(uncovered, '"No milestones yet" is covered by the sticky column or clipped').toBe(true);
  });
});
