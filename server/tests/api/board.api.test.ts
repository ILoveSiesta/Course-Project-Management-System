import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { seed } from "../../prisma/seed.js";

// F-10 Progress Board (contract docs/sprints/sprint-3/F-10-progress-board.md v0.2).

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "demo-password";
const DAY = 24 * 60 * 60 * 1000;
const PREFIX = "F10-";

const tokens: Record<string, string> = {};
const teamIds: Record<string, number> = {};
let supervisor1Id: number;
let student1Id: number;

async function login(email: string, password = DEMO_PASSWORD): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, password });
  expect(res.status).toBe(200);
  return res.body.token;
}

describe("F-10 Progress Board API (GET /api/board)", () => {
  beforeAll(async () => {
    await seed();
    for (const name of ["student1", "student3", "supervisor1", "supervisor2"]) {
      tokens[name] = await login(`${name}@cpms.test`);
    }
    for (const team of await getPrisma().team.findMany()) {
      teamIds[team.name] = team.id;
    }
    supervisor1Id = (await getPrisma().user.findUniqueOrThrow({ where: { email: "supervisor1@cpms.test" } })).id;
    student1Id = (await getPrisma().user.findUniqueOrThrow({ where: { email: "student1@cpms.test" } })).id;
  });

  afterAll(async () => {
    const prisma = getPrisma();
    await prisma.feedback.deleteMany({ where: { submission: { milestone: { title: { startsWith: PREFIX } } } } });
    await prisma.grade.deleteMany({ where: { milestone: { title: { startsWith: PREFIX } } } });
    await prisma.submission.deleteMany({ where: { milestone: { title: { startsWith: PREFIX } } } });
    await prisma.milestone.deleteMany({ where: { title: { startsWith: PREFIX } } });
    await prisma.supervisorAssignment.deleteMany({ where: { team: { name: { startsWith: PREFIX } } } });
    await prisma.teamMembership.deleteMany({ where: { team: { name: { startsWith: PREFIX } } } });
    await prisma.team.deleteMany({ where: { name: { startsWith: PREFIX } } });
    await prisma.user.deleteMany({ where: { email: { startsWith: "f10-" } } });
  });

  it("TEST-10-01: student1 gets only Team Alpha with all 5 derived statuses", async () => {
    const prisma = getPrisma();
    const now = Date.now();

    const mNotSubmitted = await prisma.milestone.create({
      data: {
        teamId: teamIds["Team Alpha"],
        title: `${PREFIX}Not submitted`,
        deadline: new Date(now + 5 * DAY),
        createdById: supervisor1Id,
      },
    });
    const mOverdue = await prisma.milestone.create({
      data: {
        teamId: teamIds["Team Alpha"],
        title: `${PREFIX}Overdue`,
        deadline: new Date(now - 2 * DAY),
        createdById: supervisor1Id,
      },
    });
    const mSubmitted = await prisma.milestone.create({
      data: {
        teamId: teamIds["Team Alpha"],
        title: `${PREFIX}Submitted`,
        deadline: new Date(now + 6 * DAY),
        createdById: supervisor1Id,
      },
    });
    await prisma.submission.create({
      data: {
        milestoneId: mSubmitted.id,
        submittedById: student1Id,
        version: 1,
        title: "v1 on time",
        link: "https://example.com/f10-sub",
        submittedAt: new Date(now - 1000),
        daysLate: 0,
      },
    });
    const mSubmittedLate = await prisma.milestone.create({
      data: {
        teamId: teamIds["Team Alpha"],
        title: `${PREFIX}Submitted late`,
        deadline: new Date(now - 2 * DAY),
        createdById: supervisor1Id,
      },
    });
    await prisma.submission.create({
      data: {
        milestoneId: mSubmittedLate.id,
        submittedById: student1Id,
        version: 1,
        title: "v1 late",
        link: "https://example.com/f10-late",
        submittedAt: new Date(now - DAY),
        daysLate: 1,
      },
    });
    const mReviewed = await prisma.milestone.create({
      data: {
        teamId: teamIds["Team Alpha"],
        title: `${PREFIX}Reviewed`,
        deadline: new Date(now + 7 * DAY),
        createdById: supervisor1Id,
      },
    });
    const revSub = await prisma.submission.create({
      data: {
        milestoneId: mReviewed.id,
        submittedById: student1Id,
        version: 1,
        title: "v1 reviewed",
        link: "https://example.com/f10-rev",
        submittedAt: new Date(now - 1000),
        daysLate: 0,
      },
    });
    await prisma.feedback.create({
      data: {
        submissionId: revSub.id,
        authorId: supervisor1Id,
        comment: "Looks good",
      },
    });

    // Team Beta milestone must not appear in student1's board
    const betaMilestone = await prisma.milestone.create({
      data: {
        teamId: teamIds["Team Beta"],
        title: `${PREFIX}Beta only`,
        deadline: new Date(now + 4 * DAY),
        createdById: supervisor1Id,
      },
    });

    const res = await request(app).get("/api/board").set("Authorization", `Bearer ${tokens.student1}`);
    expect(res.status).toBe(200);
    expect(typeof res.body.generatedAt).toBe("string");
    expect(Number.isNaN(Date.parse(res.body.generatedAt))).toBe(false);

    expect(res.body.teams).toHaveLength(1);
    const alpha = res.body.teams[0];
    expect(alpha.id).toBe(teamIds["Team Alpha"]);
    expect(alpha.name).toBe("Team Alpha");

    const byId = new Map<number, { status: string; title: string; columnKey: string }>(
      alpha.milestones.map((m: { id: number; status: string; title: string; columnKey: string }) => [m.id, m])
    );

    expect(byId.get(mNotSubmitted.id)?.status).toBe("Not submitted");
    expect(byId.get(mOverdue.id)?.status).toBe("Overdue");
    expect(byId.get(mSubmitted.id)?.status).toBe("Submitted");
    expect(byId.get(mSubmittedLate.id)?.status).toBe("Submitted late");
    expect(byId.get(mReviewed.id)?.status).toBe("Reviewed");
    expect(byId.get(mReviewed.id)?.columnKey).toBe(`${PREFIX}Reviewed`);
    expect(byId.has(betaMilestone.id)).toBe(false);
  });

  it("TEST-10-02: supervisor1 gets assigned teams sorted by name, shared F-06 title in one column, and columns ordered by first deadline", async () => {
    const now = Date.now();
    const sharedDeadline = new Date(now + 20 * DAY).toISOString();
    const earlierDeadline = new Date(now + 15 * DAY).toISOString();

    const sharedRes = await request(app)
      .post("/api/milestones")
      .set("Authorization", `Bearer ${tokens.supervisor1}`)
      .send({
        teamIds: [teamIds["Team Alpha"], teamIds["Team Beta"]],
        title: `${PREFIX}Board check`,
        deadline: sharedDeadline,
      });
    expect(sharedRes.status).toBe(201);

    const alphaOnlyRes = await request(app)
      .post(`/api/teams/${teamIds["Team Alpha"]}/milestones`)
      .set("Authorization", `Bearer ${tokens.supervisor1}`)
      .send({
        title: `${PREFIX}Alpha earlier`,
        deadline: earlierDeadline,
      });
    expect(alphaOnlyRes.status).toBe(201);

    // Query params must be ignored (§2.2)
    const res = await request(app)
      .get("/api/board?status=Reviewed&teamId=999999")
      .set("Authorization", `Bearer ${tokens.supervisor1}`);
    expect(res.status).toBe(200);

    const teamNames = res.body.teams.map((t: { name: string }) => t.name);
    const sortedNames = [...teamNames].sort((a, b) => a.localeCompare(b));
    expect(teamNames).toEqual(sortedNames);

    const alpha = res.body.teams.find((t: { id: number }) => t.id === teamIds["Team Alpha"]);
    const beta = res.body.teams.find((t: { id: number }) => t.id === teamIds["Team Beta"]);
    expect(alpha).toBeDefined();
    expect(beta).toBeDefined();

    const sharedCols = res.body.columns.filter((c: { key: string }) => c.key === `${PREFIX}Board check`);
    expect(sharedCols).toHaveLength(1);
    expect(sharedCols[0].title).toBe(`${PREFIX}Board check`);

    const alphaTitles = alpha.milestones.map((m: { title: string }) => m.title);
    const betaTitles = beta.milestones.map((m: { title: string }) => m.title);
    expect(alphaTitles).toContain(`${PREFIX}Board check`);
    expect(alphaTitles).toContain(`${PREFIX}Alpha earlier`);
    expect(betaTitles).toContain(`${PREFIX}Board check`);
    expect(betaTitles).not.toContain(`${PREFIX}Alpha earlier`);

    // Columns ordered by firstDeadline ascending, then title
    const earlierIdx = res.body.columns.findIndex((c: { key: string }) => c.key === `${PREFIX}Alpha earlier`);
    const sharedIdx = res.body.columns.findIndex((c: { key: string }) => c.key === `${PREFIX}Board check`);
    expect(earlierIdx).toBeGreaterThanOrEqual(0);
    expect(sharedIdx).toBeGreaterThan(earlierIdx);
  });

  it("TEST-10-03: board status matches GET /api/milestones/:id including Overdue after 7-day window closes", async () => {
    const prisma = getPrisma();
    const pastClosed = await prisma.milestone.create({
      data: {
        teamId: teamIds["Team Alpha"],
        title: `${PREFIX}Past 10d closed`,
        deadline: new Date(Date.now() - 10 * DAY),
        createdById: supervisor1Id,
      },
    });

    const [boardRes, detailRes] = await Promise.all([
      request(app).get("/api/board").set("Authorization", `Bearer ${tokens.supervisor1}`),
      request(app).get(`/api/milestones/${pastClosed.id}`).set("Authorization", `Bearer ${tokens.supervisor1}`),
    ]);

    expect(boardRes.status).toBe(200);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.milestone.status).toBe("Overdue");

    const alpha = boardRes.body.teams.find((t: { id: number }) => t.id === teamIds["Team Alpha"]);
    const onBoard = alpha.milestones.find((m: { id: number }) => m.id === pastClosed.id);
    expect(onBoard).toBeDefined();
    expect(onBoard.status).toBe("Overdue");

    // Verify every F10 milestone on Team Alpha matches its detail endpoint
    const f10AlphaMilestones = alpha.milestones.filter((m: { title: string }) => m.title.startsWith(PREFIX));
    for (const m of f10AlphaMilestones) {
      const d = await request(app)
        .get(`/api/milestones/${m.id}`)
        .set("Authorization", `Bearer ${tokens.supervisor1}`);
      expect(d.status).toBe(200);
      expect(m.status).toBe(d.body.milestone.status);
    }
  });

  it("TEST-10-04: enforces backend scope (student3/supervisor2 never see Alpha) and 401 without valid token", async () => {
    const prisma = getPrisma();
    const alphaSecret = await prisma.milestone.create({
      data: {
        teamId: teamIds["Team Alpha"],
        title: `${PREFIX}Alpha scope secret`,
        deadline: new Date(Date.now() + 9 * DAY),
        createdById: supervisor1Id,
      },
    });

    // Positive controls: student1 and supervisor1 see Team Alpha and alphaSecret
    for (const caller of ["student1", "supervisor1"] as const) {
      const ctrl = await request(app).get("/api/board").set("Authorization", `Bearer ${tokens[caller]}`);
      expect(ctrl.status).toBe(200);
      const alpha = ctrl.body.teams.find((t: { id: number }) => t.id === teamIds["Team Alpha"]);
      expect(alpha).toBeDefined();
      expect(alpha.milestones.some((m: { id: number }) => m.id === alphaSecret.id)).toBe(true);
    }

    // Out-of-scope callers: student3 (Team Beta) and supervisor2 (unassigned to Alpha)
    for (const caller of ["student3", "supervisor2"] as const) {
      const res = await request(app).get("/api/board").set("Authorization", `Bearer ${tokens[caller]}`);
      expect(res.status).toBe(200);
      expect(res.body.teams.some((t: { id: number }) => t.id === teamIds["Team Alpha"])).toBe(false);
      const allMilestoneIds = res.body.teams.flatMap((t: { milestones: { id: number }[] }) =>
        t.milestones.map((m) => m.id)
      );
      expect(allMilestoneIds).not.toContain(alphaSecret.id);
    }

    // Unauthenticated: no token and invalid token -> 401 UNAUTHENTICATED
    const noToken = await request(app).get("/api/board");
    expect(noToken.status).toBe(401);
    expect(noToken.body.error.code).toBe("UNAUTHENTICATED");

    const badToken = await request(app).get("/api/board").set("Authorization", "Bearer invalid.token.here");
    expect(badToken.status).toBe(401);
    expect(badToken.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("TEST-10-05: handles empty team (milestones: []), unassigned student (teams: []), and unassigned supervisor (teams: [])", async () => {
    const prisma = getPrisma();
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    const emptyTeam = await prisma.team.create({
      data: {
        name: `${PREFIX}Empty Team`,
        supervisorAssignments: { create: { supervisorId: supervisor1Id } },
      },
    });

    await prisma.user.create({
      data: {
        name: "F10 Unassigned Student",
        email: "f10-unassigned-student@cpms.test",
        passwordHash,
        role: "STUDENT",
      },
    });
    await prisma.user.create({
      data: {
        name: "F10 Unassigned Supervisor",
        email: "f10-unassigned-supervisor@cpms.test",
        passwordHash,
        role: "SUPERVISOR",
      },
    });

    const supRes = await request(app).get("/api/board").set("Authorization", `Bearer ${tokens.supervisor1}`);
    expect(supRes.status).toBe(200);
    const foundEmpty = supRes.body.teams.find((t: { id: number }) => t.id === emptyTeam.id);
    expect(foundEmpty).toBeDefined();
    expect(foundEmpty.name).toBe(`${PREFIX}Empty Team`);
    expect(foundEmpty.milestones).toEqual([]);

    const studentToken = await login("f10-unassigned-student@cpms.test");
    const stuRes = await request(app).get("/api/board").set("Authorization", `Bearer ${studentToken}`);
    expect(stuRes.status).toBe(200);
    expect(stuRes.body.teams).toEqual([]);
    expect(stuRes.body.columns).toEqual([]);

    const freeSupToken = await login("f10-unassigned-supervisor@cpms.test");
    const freeSupRes = await request(app).get("/api/board").set("Authorization", `Bearer ${freeSupToken}`);
    expect(freeSupRes.status).toBe(200);
    expect(freeSupRes.body.teams).toEqual([]);
    expect(freeSupRes.body.columns).toEqual([]);
  });
});
