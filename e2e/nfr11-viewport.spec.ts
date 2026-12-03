import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { test, expect, type APIRequestContext, type Locator, type Page, type TestInfo } from "@playwright/test";
import { DEMO_PASSWORD, loginAs, logout } from "./helpers.js";

// NFR-11 / TD-03 (#115): all Sprint 1-3 screens (including F-10..F-13) at 375 px and 1280 px
// with horizontal-overflow assertions, visible primary actions, screenshots, and full DB cleanup.

const VIEWPORTS = [
  { label: "375px", width: 375, height: 812 },
  { label: "1280px", width: 1280, height: 800 },
] as const;

const ts = Date.now();
const milestoneTitle = `NFR11 Viewport Milestone ${ts}-${"W".repeat(80)}`;
const submissionTitle = `NFR11 Viewport v1 ${ts}-${"V".repeat(80)}`;

let alphaId = 0;
let milestoneId = 0;

function loadDatabaseUrl(): string | undefined {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  try {
    const envPath = path.resolve(process.cwd(), "server/.env");
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      const match = content.match(/^DATABASE_URL=(.*)$/m);
      if (match && match[1].trim()) {
        return match[1].trim().replace(/^["']|["']$/g, "");
      }
    }
  } catch {
    // Fall back to Prisma default env resolution
  }
  return undefined;
}

async function loginToken(request: APIRequestContext, email: string): Promise<string> {
  const res = await request.post("/api/auth/login", {
    data: { email, password: DEMO_PASSWORD },
  });
  expect(res.status()).toBe(200);
  return ((await res.json()) as { token: string }).token;
}

async function seedFixture(request: APIRequestContext) {
  const supHeaders = { Authorization: `Bearer ${await loginToken(request, "supervisor1@cpms.test")}` };
  const stuHeaders = { Authorization: `Bearer ${await loginToken(request, "student1@cpms.test")}` };

  const teamsRes = await request.get("/api/teams", { headers: supHeaders });
  expect(teamsRes.status()).toBe(200);
  const { teams } = (await teamsRes.json()) as { teams: Array<{ id: number; name: string }> };
  const alpha = teams.find((t) => t.name === "Team Alpha");
  expect(alpha).toBeDefined();
  alphaId = alpha!.id;

  const deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const milestoneRes = await request.post(`/api/teams/${alphaId}/milestones`, {
    headers: supHeaders,
    data: { title: milestoneTitle, deadline },
  });
  expect(milestoneRes.status()).toBe(201);
  milestoneId = ((await milestoneRes.json()) as { milestone: { id: number } }).milestone.id;

  const subRes = await request.post(`/api/milestones/${milestoneId}/submissions`, {
    headers: stuHeaders,
    data: { title: submissionTitle, link: "https://example.com/nfr11-v1" },
  });
  expect(subRes.status()).toBe(201);
  const submissionId = ((await subRes.json()) as { submission: { id: number } }).submission.id;

  const fbRes = await request.post(`/api/submissions/${submissionId}/feedback`, {
    headers: supHeaders,
    data: { comment: "NFR11 Viewport feedback" },
  });
  expect(fbRes.status()).toBe(201);

  const gradeRes = await request.put(`/api/milestones/${milestoneId}/grade`, {
    headers: supHeaders,
    data: { score: 88, version: 1 },
  });
  expect(gradeRes.status()).toBe(200);
}

async function cleanupFixture() {
  if (!milestoneId) return;
  const require = createRequire(path.resolve(process.cwd(), "package.json"));
  const clientPath = path.resolve(process.cwd(), "server/node_modules/@prisma/client");
  const { PrismaClient } = require(clientPath) as {
    PrismaClient: new (opts?: { datasources?: { db: { url: string } } }) => {
      grade: { deleteMany: (args: unknown) => Promise<unknown> };
      feedback: { deleteMany: (args: unknown) => Promise<unknown> };
      submission: { deleteMany: (args: unknown) => Promise<unknown> };
      milestone: { deleteMany: (args: unknown) => Promise<unknown> };
      $disconnect: () => Promise<void>;
    };
  };
  const dbUrl = loadDatabaseUrl();
  const prisma = dbUrl ? new PrismaClient({ datasources: { db: { url: dbUrl } } }) : new PrismaClient();
  try {
    await prisma.grade.deleteMany({ where: { milestoneId } });
    await prisma.feedback.deleteMany({ where: { submission: { milestoneId } } });
    await prisma.submission.deleteMany({ where: { milestoneId } });
    await prisma.milestone.deleteMany({ where: { id: milestoneId } });
  } finally {
    await prisma.$disconnect();
  }
}

async function assertFitsViewport(page: Page, primaryAction: Locator, label: string, width: number) {
  await expect(primaryAction, `${label} primary action visible`).toBeVisible();
  const box = await primaryAction.boundingBox();
  expect(box, `${label} primary action bounding box`).not.toBeNull();
  expect(box!.x, `${label} action left >= 0`).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width, `${label} action right <= ${width}`).toBeLessThanOrEqual(width + 0.5);

  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(metrics.scrollWidth, `${label} no horizontal overflow`).toBeLessThanOrEqual(metrics.innerWidth);
}

async function checkScreen(
  page: Page,
  testInfo: TestInfo,
  slug: string,
  verify: (vp: (typeof VIEWPORTS)[number]) => Promise<Locator>
) {
  const screenshotDir = process.env.NFR11_SCREENSHOT_DIR || testInfo.outputPath("nfr11-screenshots");
  fs.mkdirSync(screenshotDir, { recursive: true });

  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const primaryAction = await verify(vp);
    await assertFitsViewport(page, primaryAction, `${slug}-${vp.label}`, vp.width);

    const filePath = path.join(screenshotDir, `${slug}-${vp.label}.png`);
    await page.screenshot({ path: filePath, fullPage: true });
    await testInfo.attach(`${slug}-${vp.label}`, { path: filePath, contentType: "image/png" });
  }
}

test.describe("NFR-11 all-screen viewport suite (TEST-NFR11-01)", () => {
  test.beforeAll(async ({ request }) => {
    await seedFixture(request);
  });

  test.afterAll(async () => {
    await cleanupFixture();
  });

  test("TEST-NFR11-01: all 12 student and supervisor screens fit 375 px and 1280 px without horizontal scroll and save screenshots", async ({
    page,
  }, testInfo) => {
    // 1. Login (/login)
    await page.goto("/login");
    await checkScreen(page, testInfo, "01-login", async () => {
      await expect(page.getByLabel("Email")).toBeVisible();
      await expect(page.getByLabel("Password")).toBeVisible();
      return page.getByRole("button", { name: "Log in" });
    });

    // Student screens
    await loginAs(page, "student1@cpms.test");
    await expect(page).toHaveURL(/\/student$/);

    // 2. Student Dashboard (/student)
    await checkScreen(page, testInfo, "02-student-dashboard", async () => {
      await expect(page.getByRole("heading", { name: "Student Dashboard" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
      await expect(page.getByRole("link", { name: milestoneTitle })).toBeVisible();
      return page.getByRole("link", { name: "Progress board" });
    });

    // 3. Student Progress Board (/student/board)
    await page.goto("/student/board");
    await expect(page).toHaveURL(/\/student\/board$/);
    await checkScreen(page, testInfo, "03-student-board", async () => {
      await expect(page.getByRole("heading", { name: "Progress board" })).toBeVisible();
      await expect(page.locator(".board-group .badge").first()).toBeVisible();
      return page.getByRole("link", { name: "← Back to dashboard" });
    });

    // 4. Student Milestone Detail (/student/milestones/:milestoneId)
    await page.goto(`/student/milestones/${milestoneId}`);
    await expect(page).toHaveURL(new RegExp(`/student/milestones/${milestoneId}$`));
    await checkScreen(page, testInfo, "04-student-milestone", async () => {
      await expect(page.getByRole("heading", { name: milestoneTitle })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Resubmit work" })).toBeVisible();
      return page.getByRole("link", { name: "View revision history" });
    });

    // 5. Student Revision History (/student/milestones/:milestoneId/history)
    await page.goto(`/student/milestones/${milestoneId}/history`);
    await expect(page).toHaveURL(new RegExp(`/student/milestones/${milestoneId}/history$`));
    await checkScreen(page, testInfo, "05-student-history", async () => {
      await expect(page.getByRole("heading", { name: /Revision history/i })).toBeVisible();
      await expect(page.getByRole("link", { name: "← Back to milestone" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Oldest first" })).toBeVisible();
      return page.getByRole("button", { name: "Newest first" });
    });

    await logout(page);

    // Supervisor screens
    await loginAs(page, "supervisor1@cpms.test");
    await expect(page).toHaveURL(/\/supervisor$/);

    // 6. Supervisor Dashboard (/supervisor)
    await checkScreen(page, testInfo, "06-supervisor-dashboard", async () => {
      await expect(page.getByRole("heading", { name: "Supervisor Dashboard" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Progress board" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Summary report" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Submissions" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Open team" }).first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
      return page.getByRole("button", { name: "Create team" });
    });

    // 7. Supervisor Progress Board (/supervisor/board)
    await page.goto("/supervisor/board");
    await expect(page).toHaveURL(/\/supervisor\/board$/);
    await checkScreen(page, testInfo, "07-supervisor-board", async (vp) => {
      await expect(page.getByRole("heading", { name: "Progress board" })).toBeVisible();
      if (vp.width < 768) {
        await expect(page.locator(".board-mobile")).toBeVisible();
        await expect(page.locator(".board-desktop")).toBeHidden();
      } else {
        await expect(page.locator(".board-desktop table")).toBeVisible();
        await expect(page.locator(".board-mobile")).toBeHidden();
      }
      return page.getByRole("link", { name: "← Back to dashboard" });
    });

    // 8. Supervisor Summary Report (/supervisor/report)
    await page.goto("/supervisor/report");
    await expect(page).toHaveURL(/\/supervisor\/report$/);
    await checkScreen(page, testInfo, "08-supervisor-report", async (vp) => {
      await expect(page.getByRole("heading", { name: "Summary report" })).toBeVisible();
      if (vp.width < 1024) {
        await expect(page.locator(".report-cards")).toBeVisible();
      } else {
        await expect(page.locator(".report-table")).toBeVisible();
      }
      return page.getByRole("link", { name: "Back to dashboard" });
    });

    // 9. Supervisor Submissions Filter (/supervisor/submissions)
    await page.goto("/supervisor/submissions");
    await expect(page).toHaveURL(/\/supervisor\/submissions$/);
    await checkScreen(page, testInfo, "09-supervisor-submissions", async () => {
      await expect(page.getByRole("heading", { name: "Submissions" })).toBeVisible();
      await expect(page.getByRole("link", { name: "Back to dashboard" })).toBeVisible();
      await expect(page.getByLabel("Team")).toBeVisible();
      await expect(page.getByLabel("Milestone")).toBeVisible();
      await expect(page.getByLabel("Status")).toBeVisible();
      return page.getByRole("link", { name: "Open milestone" }).first();
    });

    // 10. Supervisor Team Detail (/supervisor/teams/:teamId)
    await page.goto(`/supervisor/teams/${alphaId}`);
    await expect(page).toHaveURL(new RegExp(`/supervisor/teams/${alphaId}$`));
    await checkScreen(page, testInfo, "10-supervisor-team", async () => {
      await expect(page.getByRole("heading", { name: "Team Alpha" })).toBeVisible();
      await expect(page.getByRole("link", { name: "← My teams" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Add member" })).toBeVisible();
      return page.getByRole("button", { name: "Create milestone" });
    });

    // 11. Supervisor Milestone Detail (/supervisor/milestones/:milestoneId)
    await page.goto(`/supervisor/milestones/${milestoneId}`);
    await expect(page).toHaveURL(new RegExp(`/supervisor/milestones/${milestoneId}$`));
    await checkScreen(page, testInfo, "11-supervisor-milestone", async () => {
      await expect(page.getByRole("heading", { name: milestoneTitle })).toBeVisible();
      await expect(page.getByRole("link", { name: "View revision history" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Save grade" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Release grade" })).toBeVisible();
      return page.getByRole("button", { name: "Edit milestone" });
    });

    // 12. Supervisor Revision History (/supervisor/milestones/:milestoneId/history)
    await page.goto(`/supervisor/milestones/${milestoneId}/history`);
    await expect(page).toHaveURL(new RegExp(`/supervisor/milestones/${milestoneId}/history$`));
    await checkScreen(page, testInfo, "12-supervisor-history", async () => {
      await expect(page.getByRole("heading", { name: /Revision history/i })).toBeVisible();
      await expect(page.getByRole("link", { name: "← Back to milestone" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Oldest first" })).toBeVisible();
      return page.getByRole("button", { name: "Newest first" });
    });
  });
});
