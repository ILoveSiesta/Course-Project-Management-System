import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import os from "os";
import { performance } from "perf_hooks";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { seed } from "../../prisma/seed.js";

// NFR-10 / SR-05 measurement (contract docs/sprints/sprint-3/F-11-summary-report.md v0.2 §2.4, TEST-11-09).
// Run with `npm run test:perf --prefix server` (not part of `npm test`). Uses the separate test database only.

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "demo-password";
const TEAMS = 20;
const MILESTONES_PER_TEAM = 10;
const VERSIONS = 3;
const WARM_UP = 5;
const MEASURED = 30;
const P95_LIMIT_MS = 500;
const TEAM_PREFIX = "NFR10 Team ";
const USER_PREFIX = "nfr10-";
const DAY = 24 * 60 * 60 * 1000;

let token = "";
let firstTeamId = 0;

// Each feature adds its endpoint here when it is implemented (F-12 /api/submissions added in #114).
const endpoints: Array<{ name: string; path: () => string }> = [
  { name: "GET /api/reports/summary", path: () => "/api/reports/summary" },
  { name: "GET /api/board", path: () => "/api/board" },
  { name: "GET /api/submissions", path: () => "/api/submissions" },
  { name: "GET /api/teams/:teamId/milestones", path: () => `/api/teams/${firstTeamId}/milestones` },
];

async function cleanup() {
  const prisma = getPrisma();
  const teamFilter = { team: { name: { startsWith: TEAM_PREFIX } } };
  await prisma.grade.deleteMany({ where: { milestone: teamFilter } });
  await prisma.feedback.deleteMany({ where: { submission: { milestone: teamFilter } } });
  await prisma.submission.deleteMany({ where: { milestone: teamFilter } });
  await prisma.milestone.deleteMany({ where: teamFilter });
  await prisma.supervisorAssignment.deleteMany({ where: teamFilter });
  await prisma.team.deleteMany({ where: { name: { startsWith: TEAM_PREFIX } } });
  await prisma.user.deleteMany({ where: { email: { startsWith: USER_PREFIX } } });
}

async function createDataset() {
  const prisma = getPrisma();
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 4);
  const supervisor = await prisma.user.create({
    data: { email: `${USER_PREFIX}supervisor@cpms.test`, name: "NFR-10 Supervisor", role: "SUPERVISOR", passwordHash },
  });
  const student = await prisma.user.create({
    data: { email: `${USER_PREFIX}student@cpms.test`, name: "NFR-10 Student", role: "STUDENT", passwordHash },
  });

  const now = Date.now();
  for (let t = 1; t <= TEAMS; t++) {
    const team = await prisma.team.create({
      data: {
        name: `${TEAM_PREFIX}${String(t).padStart(2, "0")}`,
        supervisorAssignments: { create: { supervisorId: supervisor.id } },
      },
    });
    if (t === 1) firstTeamId = team.id;

    for (let m = 1; m <= MILESTONES_PER_TEAM; m++) {
      const index = (t - 1) * MILESTONES_PER_TEAM + m;
      const releasedGrade = index % 4 === 0; // a quarter of the milestones
      const milestone = await prisma.milestone.create({
        data: {
          teamId: team.id,
          title: `NFR10 milestone ${m}`,
          deadline: new Date(now + (m - 5) * DAY),
          createdById: supervisor.id,
          gradesReleasedAt: releasedGrade ? new Date(now) : null,
        },
      });
      await prisma.submission.createMany({
        data: Array.from({ length: VERSIONS }, (_, i) => ({
          milestoneId: milestone.id,
          version: i + 1,
          daysLate: i === VERSIONS - 1 && m <= 3 ? 1 : 0,
          submittedById: student.id,
          title: `NFR10 v${i + 1}`,
          link: `https://example.com/nfr10/${milestone.id}/${i + 1}`,
        })),
      });
      const latest = await prisma.submission.findUniqueOrThrow({
        where: { milestoneId_version: { milestoneId: milestone.id, version: VERSIONS } },
      });
      if (index % 2 === 0) {
        // feedback on the latest version of half the milestones
        await prisma.feedback.create({ data: { submissionId: latest.id, authorId: supervisor.id, comment: "NFR10" } });
      }
      if (releasedGrade) {
        await prisma.grade.create({
          data: { milestoneId: milestone.id, submissionId: latest.id, score: 50 + (index % 50), gradedById: supervisor.id },
        });
      }
    }
  }

  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: `${USER_PREFIX}supervisor@cpms.test`, password: DEMO_PASSWORD });
  expect(login.status).toBe(200);
  token = login.body.token;
}

function percentile(sorted: number[], p: number): number {
  // nearest rank: the ceil(p/100 * n)-th value (the 29th of 30 for p95)
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.max(0, rank - 1)];
}

describe("NFR-10 response time (SR-05)", () => {
  beforeAll(async () => {
    await seed();
    await cleanup();
    await createDataset();
  });

  afterAll(async () => {
    await cleanup();
  });

  it("TEST-11-09: p95 of each list/report endpoint is at most 500 ms on 20 teams × 10 milestones × 3 versions", async () => {
    const results: Array<{ endpoint: string; p50: number; p95: number; max: number }> = [];

    for (const endpoint of endpoints) {
      const call = () => request(app).get(endpoint.path()).set("Authorization", `Bearer ${token}`);
      for (let i = 0; i < WARM_UP; i++) {
        const res = await call();
        expect(res.status, endpoint.name).toBe(200);
      }
      const times: number[] = [];
      for (let i = 0; i < MEASURED; i++) {
        const start = performance.now();
        const res = await call();
        times.push(performance.now() - start);
        expect(res.status, endpoint.name).toBe(200);
      }
      times.sort((a, b) => a - b);
      results.push({
        endpoint: endpoint.name,
        p50: percentile(times, 50),
        p95: percentile(times, 95),
        max: times[times.length - 1],
      });
    }

    const summary = await request(app).get("/api/reports/summary").set("Authorization", `Bearer ${token}`);
    expect(summary.body.teams).toHaveLength(TEAMS);
    expect(summary.body.totals.milestoneCount).toBe(TEAMS * MILESTONES_PER_TEAM);
    const submissions = await request(app).get("/api/submissions").set("Authorization", `Bearer ${token}`);
    expect(submissions.body.submissions).toHaveLength(TEAMS * MILESTONES_PER_TEAM * VERSIONS);

    const fmt = (n: number) => n.toFixed(1).padStart(8);
    const lines = [
      `NFR-10 dataset: ${TEAMS} teams × ${MILESTONES_PER_TEAM} milestones × ${VERSIONS} versions; ${WARM_UP} warm-up + ${MEASURED} measured calls`,
      `machine: ${os.cpus()[0]?.model ?? "unknown CPU"}, ${os.cpus().length} cores, ${Math.round(os.totalmem() / 2 ** 30)} GB, ${os.platform()} ${os.release()}, node ${process.version}`,
      `${"endpoint".padEnd(36)}  p50 (ms)  p95 (ms)  max (ms)`,
      ...results.map((r) => `${r.endpoint.padEnd(36)}${fmt(r.p50)}  ${fmt(r.p95)}  ${fmt(r.max)}`),
    ];
    console.log(lines.join("\n"));

    for (const r of results) {
      expect(r.p95, r.endpoint).toBeLessThanOrEqual(P95_LIMIT_MS);
    }
  });
});
