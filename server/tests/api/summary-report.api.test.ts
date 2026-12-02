import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { seed } from "../../prisma/seed.js";

// F-11 Supervisor Summary Report (contract docs/sprints/sprint-3/F-11-summary-report.md v0.2).
// The tests use their own teams ("F11 ...") because the seed teams can hold data left by other test files.

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "demo-password";
const DAY = 24 * 60 * 60 * 1000;
// Deadlines a bit less than N days ago, so daysLate (rounded up) is exactly N when the request arrives.
const MARGIN = 10 * 60 * 1000;
const TEAM_PREFIX = "F11 ";
const USER_PREFIX = "f11-";
const STATUSES = ["Not submitted", "Overdue", "Submitted", "Submitted late", "Reviewed"] as const;

type StatusCounts = Record<(typeof STATUSES)[number], number>;
interface ReportRow {
  teamId: number;
  teamName: string;
  milestoneCount: number;
  statusCounts: StatusCounts;
  lateSubmissions: number;
  releasedGradeCount: number;
  averageReleasedGrade: number | null;
}

const tokens: Record<string, string> = {};
const teams: Record<string, number> = {};
let supervisor1Id: number;
let student1Id: number;

async function login(email: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, password: DEMO_PASSWORD });
  expect(res.status).toBe(200);
  return res.body.token;
}

function getReport(token?: string) {
  const req = request(app).get("/api/reports/summary");
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
}

function rowFor(body: { teams: ReportRow[] }, teamName: string): ReportRow {
  const row = body.teams.find((t) => t.teamName === teamName);
  expect(row, `row for ${teamName}`).toBeDefined();
  return row!;
}

// Half-up to one decimal place with integers (contract §2.2).
function expectedAverage(scores: number[]): number | null {
  if (scores.length === 0) return null;
  const sum = scores.reduce((a, b) => a + b, 0);
  return Math.floor((20 * sum + scores.length) / (2 * scores.length)) / 10;
}

async function createTeam(name: string, supervisorId: number) {
  const team = await getPrisma().team.create({
    data: { name: `${TEAM_PREFIX}${name}`, supervisorAssignments: { create: { supervisorId } } },
  });
  teams[name] = team.id;
  return team.id;
}

async function createMilestone(teamId: number, title: string, deadline: Date, gradesReleasedAt: Date | null = null) {
  return getPrisma().milestone.create({
    data: { teamId, title: `F11-${title}`, deadline, createdById: supervisor1Id, gradesReleasedAt },
  });
}

async function createSubmission(milestoneId: number, version: number, daysLate: number) {
  return getPrisma().submission.create({
    data: {
      milestoneId,
      version,
      daysLate,
      submittedById: student1Id,
      title: `F11 v${version}`,
      link: `https://example.com/f11/${milestoneId}/v${version}`,
    },
  });
}

async function createGrade(milestoneId: number, submissionId: number, score: number) {
  return getPrisma().grade.create({ data: { milestoneId, submissionId, score, gradedById: supervisor1Id } });
}

async function createUser(email: string, role: "STUDENT" | "SUPERVISOR", name: string) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 4);
  return getPrisma().user.create({ data: { email, name, role, passwordHash } });
}

async function cleanup() {
  const prisma = getPrisma();
  const teamFilter = { team: { name: { startsWith: TEAM_PREFIX } } };
  await prisma.grade.deleteMany({ where: { milestone: teamFilter } });
  await prisma.feedback.deleteMany({ where: { submission: { milestone: teamFilter } } });
  await prisma.submission.deleteMany({ where: { milestone: teamFilter } });
  await prisma.milestone.deleteMany({ where: teamFilter });
  await prisma.supervisorAssignment.deleteMany({ where: teamFilter });
  await prisma.teamMembership.deleteMany({ where: teamFilter });
  await prisma.team.deleteMany({ where: { name: { startsWith: TEAM_PREFIX } } });
  await prisma.user.deleteMany({ where: { email: { startsWith: USER_PREFIX } } });
}

describe("F-11 Supervisor Summary Report API", () => {
  beforeAll(async () => {
    await seed();
    await cleanup();
    const prisma = getPrisma();
    supervisor1Id = (await prisma.user.findUniqueOrThrow({ where: { email: "supervisor1@cpms.test" } })).id;
    student1Id = (await prisma.user.findUniqueOrThrow({ where: { email: "student1@cpms.test" } })).id;

    const now = Date.now();
    const future = new Date(now + 5 * DAY);
    const past = new Date(now - 3 * DAY);
    const released = new Date(now - DAY);

    // F11 Alpha: one milestone per BR-12 status, grades 70 and 85 released, 10 not released.
    const alpha = await createTeam("Alpha", supervisor1Id);
    await createMilestone(alpha, "Alpha not submitted", future);
    await createMilestone(alpha, "Alpha overdue", past);
    const submitted = await createMilestone(alpha, "Alpha submitted", future, released);
    const submittedV1 = await createSubmission(submitted.id, 1, 0);
    await createGrade(submitted.id, submittedV1.id, 70);
    const late = await createMilestone(alpha, "Alpha submitted late", past);
    const lateV1 = await createSubmission(late.id, 1, 2);
    await createGrade(late.id, lateV1.id, 10);
    const reviewed = await createMilestone(alpha, "Alpha reviewed", past, released);
    const reviewedV1 = await createSubmission(reviewed.id, 1, 0);
    await prisma.feedback.create({ data: { submissionId: reviewedV1.id, authorId: supervisor1Id, comment: "F11 ok" } });
    await createGrade(reviewed.id, reviewedV1.id, 85);

    // F11 Beta: two milestones, one unreleased grade only.
    const beta = await createTeam("Beta", supervisor1Id);
    await createMilestone(beta, "Beta not submitted", future);
    const betaSubmitted = await createMilestone(beta, "Beta submitted", future);
    const betaV1 = await createSubmission(betaSubmitted.id, 1, 0);
    await createGrade(betaSubmitted.id, betaV1.id, 99);

    // F11 Late: submissions made through the API by a member of the team (TEST-11-02).
    const lateTeam = await createTeam("Late", supervisor1Id);
    const member = await createUser(`${USER_PREFIX}student@cpms.test`, "STUDENT", "F11 Student");
    await prisma.teamMembership.create({ data: { teamId: lateTeam, studentId: member.id } });
    await createUser(`${USER_PREFIX}unassigned@cpms.test`, "SUPERVISOR", "F11 Unassigned Supervisor");

    // F11 Empty: assigned team without milestones (TEST-11-06).
    await createTeam("Empty", supervisor1Id);

    for (const name of ["student1", "supervisor1", "supervisor2"]) {
      tokens[name] = await login(`${name}@cpms.test`);
    }
    tokens.f11Student = await login(`${USER_PREFIX}student@cpms.test`);
    tokens.unassigned = await login(`${USER_PREFIX}unassigned@cpms.test`);

    const submit = async (milestoneId: number, title: string) => {
      const res = await request(app)
        .post(`/api/milestones/${milestoneId}/submissions`)
        .set("Authorization", `Bearer ${tokens.f11Student}`)
        .send({ title, link: "https://example.com/f11-late" });
      expect(res.status).toBe(201);
      return res.body.submission as { id: number; daysLate: number };
    };

    // Milestone A: v1 late, then the deadline is extended (F-05) and v2 is on time.
    const lateA = await createMilestone(lateTeam, "Late A", new Date(now - DAY + MARGIN));
    expect((await submit(lateA.id, "A v1")).daysLate).toBe(1);
    const extended = await request(app)
      .patch(`/api/milestones/${lateA.id}`)
      .set("Authorization", `Bearer ${tokens.supervisor1}`)
      .send({ deadline: new Date(now + 2 * DAY).toISOString() });
    expect(extended.status).toBe(200);
    expect((await submit(lateA.id, "A v2")).daysLate).toBe(0);
    // Milestone B: v1 late. Milestone C: v1 on time with a released grade of 40.
    const lateB = await createMilestone(lateTeam, "Late B", new Date(now - 2 * DAY + MARGIN));
    expect((await submit(lateB.id, "B v1")).daysLate).toBe(2);
    const lateC = await createMilestone(lateTeam, "Late C", future, released);
    const cV1 = await submit(lateC.id, "C v1");
    expect(cV1.daysLate).toBe(0);
    await createGrade(lateC.id, cV1.id, 40);
  });

  afterAll(async () => {
    await cleanup();
  });

  it("TEST-11-01: status counts per team equal the BR-12 statuses of the team's milestones", async () => {
    const res = await getReport(tokens.supervisor1);
    expect(res.status).toBe(200);
    expect(new Date(res.body.generatedAt).toISOString()).toBe(res.body.generatedAt);

    const alpha = rowFor(res.body, "F11 Alpha");
    expect(alpha.teamId).toBe(teams.Alpha);
    expect(alpha.milestoneCount).toBe(5);
    expect(alpha.statusCounts).toEqual({
      "Not submitted": 1,
      Overdue: 1,
      Submitted: 1,
      "Submitted late": 1,
      Reviewed: 1,
    });

    const beta = rowFor(res.body, "F11 Beta");
    const list = await request(app)
      .get(`/api/teams/${teams.Beta}/milestones`)
      .set("Authorization", `Bearer ${tokens.supervisor1}`);
    expect(list.status).toBe(200);
    const fromList = Object.fromEntries(STATUSES.map((s) => [s, 0])) as StatusCounts;
    for (const m of list.body.milestones as Array<{ status: keyof StatusCounts }>) fromList[m.status] += 1;
    expect(beta.statusCounts).toEqual(fromList);
    expect(beta.milestoneCount).toBe(2);

    for (const row of res.body.teams as ReportRow[]) {
      const sum = STATUSES.reduce((acc, s) => acc + row.statusCounts[s], 0);
      expect(sum, row.teamName).toBe(row.milestoneCount);
    }

    // Same order as the team list (sorted by name).
    const teamList = await request(app).get("/api/teams").set("Authorization", `Bearer ${tokens.supervisor1}`);
    expect((res.body.teams as ReportRow[]).map((t) => t.teamId)).toEqual(
      (teamList.body.teams as Array<{ id: number }>).map((t) => t.id)
    );
  });

  it("TEST-11-02: late submissions count every late version, including one followed by an on-time resubmission", async () => {
    const res = await getReport(tokens.supervisor1);
    expect(res.status).toBe(200);
    expect(rowFor(res.body, "F11 Late").lateSubmissions).toBe(2);
    expect(rowFor(res.body, "F11 Alpha").lateSubmissions).toBe(1);
    expect(rowFor(res.body, "F11 Beta").lateSubmissions).toBe(0);
  });

  it("TEST-11-03: only released grades count toward the average (BR-11)", async () => {
    const res = await getReport(tokens.supervisor1);
    expect(res.status).toBe(200);
    const alpha = rowFor(res.body, "F11 Alpha");
    expect(alpha.releasedGradeCount).toBe(2);
    expect(alpha.averageReleasedGrade).toBe(77.5);
    const beta = rowFor(res.body, "F11 Beta");
    expect(beta.releasedGradeCount).toBe(0);
    expect(beta.averageReleasedGrade).toBeNull();
  });

  it("TEST-11-04: totals are the sums of the team rows and the average is over all released grades", async () => {
    const res = await getReport(tokens.supervisor1);
    expect(res.status).toBe(200);
    const rows = res.body.teams as ReportRow[];
    const totals = res.body.totals;

    expect(totals.milestoneCount).toBe(rows.reduce((a, r) => a + r.milestoneCount, 0));
    expect(totals.lateSubmissions).toBe(rows.reduce((a, r) => a + r.lateSubmissions, 0));
    expect(totals.releasedGradeCount).toBe(rows.reduce((a, r) => a + r.releasedGradeCount, 0));
    for (const s of STATUSES) {
      expect(totals.statusCounts[s], s).toBe(rows.reduce((a, r) => a + r.statusCounts[s], 0));
    }

    const releasedGrades = await getPrisma().grade.findMany({
      where: {
        milestone: {
          gradesReleasedAt: { not: null },
          team: { supervisorAssignments: { some: { supervisorId: supervisor1Id } } },
        },
      },
      select: { score: true },
    });
    const scores = releasedGrades.map((g) => g.score);
    expect(totals.releasedGradeCount).toBe(scores.length);
    expect(totals.averageReleasedGrade).toBe(expectedAverage(scores));

    const teamAverages = rows.map((r) => r.averageReleasedGrade).filter((a): a is number => a !== null);
    const meanOfMeans = teamAverages.reduce((a, b) => a + b, 0) / teamAverages.length;
    expect(totals.averageReleasedGrade).not.toBe(meanOfMeans);
  });

  it("TEST-11-05: 401 without a valid token, 403 for a student, and each supervisor sees only assigned teams", async () => {
    const positive = await getReport(tokens.supervisor1);
    expect(positive.status).toBe(200);
    rowFor(positive.body, "F11 Alpha");

    const student = await getReport(tokens.student1);
    expect(student.status).toBe(403);
    expect(student.body).toEqual({ error: { code: "FORBIDDEN", message: "Forbidden" } });

    const anonymous = await getReport();
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe("UNAUTHENTICATED");
    const badToken = await getReport("not-a-token");
    expect(badToken.status).toBe(401);
    expect(badToken.body.error.code).toBe("UNAUTHENTICATED");

    const sup2 = await getReport(tokens.supervisor2);
    expect(sup2.status).toBe(200);
    const sup2Ids = (sup2.body.teams as ReportRow[]).map((t) => t.teamId);
    expect(sup2Ids).not.toContain(teams.Alpha);
    const supervisor2 = await getPrisma().user.findUniqueOrThrow({ where: { email: "supervisor2@cpms.test" } });
    const assigned = await getPrisma().supervisorAssignment.findMany({
      where: { supervisorId: supervisor2.id },
      select: { teamId: true },
    });
    expect([...sup2Ids].sort((a, b) => a - b)).toEqual(assigned.map((a) => a.teamId).sort((a, b) => a - b));
  });

  it("TEST-11-06: an empty team shows zeros, and a supervisor without teams gets an empty report", async () => {
    const res = await getReport(tokens.supervisor1);
    expect(res.status).toBe(200);
    expect(rowFor(res.body, "F11 Empty")).toEqual({
      teamId: teams.Empty,
      teamName: "F11 Empty",
      milestoneCount: 0,
      statusCounts: { "Not submitted": 0, Overdue: 0, Submitted: 0, "Submitted late": 0, Reviewed: 0 },
      lateSubmissions: 0,
      releasedGradeCount: 0,
      averageReleasedGrade: null,
    });

    const none = await getReport(tokens.unassigned);
    expect(none.status).toBe(200);
    expect(none.body.teams).toEqual([]);
    expect(none.body.totals).toEqual({
      milestoneCount: 0,
      statusCounts: { "Not submitted": 0, Overdue: 0, Submitted: 0, "Submitted late": 0, Reviewed: 0 },
      lateSubmissions: 0,
      releasedGradeCount: 0,
      averageReleasedGrade: null,
    });
  });
});
