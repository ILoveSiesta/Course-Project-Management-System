import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { seed } from "../../prisma/seed.js";

// F-12 Submission filtering (contract docs/sprints/sprint-3/F-12-submission-filter.md v0.3).
// The file uses its own teams ("F12 ...") and users ("f12-...") so the unfiltered list of supervisor A is
// fully known: the seed teams can hold versions left by other test files.

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "demo-password";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const TEAM_PREFIX = "F12 ";
const USER_PREFIX = "f12-";
const ROW_KEYS = [
  "daysLate",
  "feedbackCount",
  "id",
  "isLatest",
  "link",
  "milestone",
  "status",
  "submittedAt",
  "submittedBy",
  "team",
  "title",
  "version",
];

interface Row {
  id: number;
  version: number;
  isLatest: boolean;
  title: string;
  link: string;
  submittedAt: string;
  daysLate: number;
  submittedBy: { id: number; name: string };
  feedbackCount: number;
  status: string;
  team: { id: number; name: string };
  milestone: { id: number; title: string; deadline: string };
}

const tokens: Record<string, string> = {};
const teams: Record<string, number> = {};
const milestones: Record<string, number> = {};
// Submission ids by label: "A1" = milestone A version 1, ...
const subs: Record<string, number> = {};

function list(query: string, token?: string) {
  const req = request(app).get(`/api/submissions${query}`);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
}

async function okIds(query: string, token = tokens.supA): Promise<number[]> {
  const res = await list(query, token);
  expect(res.status, query).toBe(200);
  return (res.body.submissions as Row[]).map((r) => r.id);
}

function expectInvalidFilter(res: request.Response, param: string, label: string) {
  expect(res.status, label).toBe(400);
  expect(res.body.error?.code, label).toBe("INVALID_FILTER");
  expect(res.body.error?.message, label).toContain(param);
  expect(res.body.submissions, label).toBeUndefined();
}

function expectNotFound(res: request.Response, label: string) {
  expect(res.status, label).toBe(404);
  expect(res.body, label).toEqual({ error: { code: "NOT_FOUND", message: "Resource not found" } });
}

async function createUser(key: string, role: "STUDENT" | "SUPERVISOR") {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 4);
  return getPrisma().user.create({
    data: { email: `${USER_PREFIX}${key}@cpms.test`, name: `F12 ${key}`, role, passwordHash },
  });
}

async function login(email: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, password: DEMO_PASSWORD });
  expect(res.status).toBe(200);
  return res.body.token;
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

describe("F-12 Submission filtering API", () => {
  beforeAll(async () => {
    await seed();
    await cleanup();
    const prisma = getPrisma();

    const supA = await createUser("sup-a", "SUPERVISOR");
    const supB = await createUser("sup-b", "SUPERVISOR");
    const students: Record<string, number> = {};
    for (const name of ["Alpha", "Beta", "Gamma"]) {
      const student = await createUser(`student-${name.toLowerCase()}`, "STUDENT");
      students[name] = student.id;
      const supervisorId = name === "Gamma" ? supB.id : supA.id;
      const team = await prisma.team.create({
        data: {
          name: `${TEAM_PREFIX}${name}`,
          supervisorAssignments: { create: { supervisorId } },
          memberships: { create: { studentId: student.id } },
        },
      });
      teams[name] = team.id;
    }

    const now = Date.now();
    const t0 = new Date(now - 2 * DAY);
    const at = (hours: number) => new Date(t0.getTime() + hours * HOUR);
    const milestoneOf = async (key: string, team: string, deadline: Date) => {
      const m = await prisma.milestone.create({
        data: { teamId: teams[team], title: `F12 milestone ${key}`, deadline, createdById: supA.id },
      });
      milestones[key] = m.id;
    };
    const version = async (key: string, team: string, v: number, submittedAt: Date, daysLate: number) => {
      const s = await prisma.submission.create({
        data: {
          milestoneId: milestones[key],
          version: v,
          title: `F12 ${key} v${v}`,
          link: `https://example.com/f12/${key}/v${v}`,
          submittedAt,
          daysLate,
          submittedById: students[team],
        },
      });
      subs[`${key}${v}`] = s.id;
    };

    // Alpha milestone A: v1 on time with feedback (Reviewed), v2 one day late without feedback (Submitted late).
    await milestoneOf("A", "Alpha", at(1));
    await version("A", "Alpha", 1, at(0), 0);
    await prisma.feedback.create({ data: { submissionId: subs.A1, authorId: supA.id, comment: "F12 feedback" } });
    await version("A", "Alpha", 2, at(3), 1);
    // Alpha milestone D: v1 on time (Submitted).
    await milestoneOf("D", "Alpha", new Date(now + DAY));
    await version("D", "Alpha", 1, at(1), 0);
    // Beta milestones B and E: v1 each with the same submittedAt (order then by id desc).
    await milestoneOf("B", "Beta", new Date(now + DAY));
    await version("B", "Beta", 1, at(2), 0);
    await milestoneOf("E", "Beta", new Date(now + DAY));
    await version("E", "Beta", 1, at(2), 0);
    // Gamma (supervisor B only) milestone C.
    await milestoneOf("C", "Gamma", new Date(now + DAY));
    await version("C", "Gamma", 1, at(0.5), 0);

    tokens.supA = await login(`${USER_PREFIX}sup-a@cpms.test`);
    tokens.supB = await login(`${USER_PREFIX}sup-b@cpms.test`);
    tokens.student1 = await login("student1@cpms.test");
  });

  afterAll(async () => {
    await cleanup();
  });

  it("TEST-12-01: unfiltered list has every version of the assigned teams, newest first, with all fields", async () => {
    const res = await list("", tokens.supA);
    expect(res.status).toBe(200);
    const rows = res.body.submissions as Row[];

    // submittedAt desc, then id desc (E and B share submittedAt; E was created later).
    expect(rows.map((r) => r.id)).toEqual([subs.A2, subs.E1, subs.B1, subs.D1, subs.A1]);
    expect(rows.map((r) => r.id)).not.toContain(subs.C1);

    for (const row of rows) expect(Object.keys(row).sort(), `row ${row.id}`).toEqual(ROW_KEYS);

    const a2 = rows.find((r) => r.id === subs.A2)!;
    expect(a2).toMatchObject({
      version: 2,
      isLatest: true,
      title: "F12 A v2",
      link: "https://example.com/f12/A/v2",
      daysLate: 1,
      feedbackCount: 0,
      status: "Submitted late",
      team: { id: teams.Alpha, name: "F12 Alpha" },
      milestone: { id: milestones.A, title: "F12 milestone A" },
      submittedBy: { name: "F12 student-alpha" },
    });
    expect(new Date(a2.submittedAt).toISOString()).toBe(a2.submittedAt);
    expect(new Date(a2.milestone.deadline).toISOString()).toBe(a2.milestone.deadline);
    expect(Object.keys(a2.submittedBy).sort()).toEqual(["id", "name"]);
    expect(Object.keys(a2.team).sort()).toEqual(["id", "name"]);
    expect(Object.keys(a2.milestone).sort()).toEqual(["deadline", "id", "title"]);

    const a1 = rows.find((r) => r.id === subs.A1)!;
    expect(a1.isLatest).toBe(false);
    expect(a1.feedbackCount).toBe(1);
    for (const id of [subs.E1, subs.B1, subs.D1]) {
      expect(rows.find((r) => r.id === id)!.isLatest, `row ${id}`).toBe(true);
    }
  });

  it("TEST-12-02: filters narrow the list and combine with AND", async () => {
    expect(await okIds(`?teamId=${teams.Alpha}`)).toEqual([subs.A2, subs.D1, subs.A1]);
    expect(await okIds(`?milestoneId=${milestones.B}`)).toEqual([subs.B1]);
    expect(await okIds("?status=Reviewed")).toEqual([subs.A1]);
    expect(await okIds("?status=Submitted")).toEqual([subs.E1, subs.B1, subs.D1]);
    expect(await okIds(`?teamId=${teams.Alpha}&status=Submitted%20late`)).toEqual([subs.A2]);
    // "+" is a space in a query string (what URLSearchParams sends).
    expect(await okIds(`?teamId=${teams.Alpha}&status=Submitted+late`)).toEqual([subs.A2]);
    expect(await okIds(`?teamId=${teams.Alpha}&milestoneId=${milestones.A}&status=Reviewed`)).toEqual([subs.A1]);
    expect(await okIds(`?teamId=${teams.Beta}&status=Reviewed`)).toEqual([]);
    // Both filters are in scope but the milestone belongs to another team.
    expect(await okIds(`?teamId=${teams.Alpha}&milestoneId=${milestones.B}`)).toEqual([]);
    // Unknown parameters are ignored.
    expect(await okIds(`?teamId=${teams.Beta}&sort=asc`)).toEqual([subs.E1, subs.B1]);
  });

  it("TEST-12-03: each version has its own status and keeps it after a newer version", async () => {
    const res = await list(`?teamId=${teams.Alpha}`, tokens.supA);
    expect(res.status).toBe(200);
    const status = Object.fromEntries((res.body.submissions as Row[]).map((r) => [r.id, r.status]));
    expect(status).toEqual({
      [subs.A1]: "Reviewed",
      [subs.A2]: "Submitted late",
      [subs.D1]: "Submitted",
    });
  });

  it("TEST-12-04: malformed filters are rejected with 400 INVALID_FILTER naming the parameter", async () => {
    const cases: Array<[string, string]> = [
      ["?teamId=abc", "teamId"],
      ["?teamId=0", "teamId"],
      ["?teamId=-1", "teamId"],
      ["?teamId=01", "teamId"],
      ["?teamId=%2B1", "teamId"],
      ["?teamId=%201", "teamId"],
      ["?teamId=1.0", "teamId"],
      ["?teamId=1e3", "teamId"],
      ["?teamId=0x10", "teamId"],
      ["?milestoneId=0", "milestoneId"],
      ["?milestoneId=abc", "milestoneId"],
      ["?status=Overdue", "status"],
      ["?status=Not%20submitted", "status"],
      ["?status=reviewed", "status"],
      ["?status=%zz", "status"],
      // The first invalid parameter in the order teamId, milestoneId, status is reported.
      ["?teamId=abc&status=Overdue", "teamId"],
      ["?status=Overdue&milestoneId=x", "milestoneId"],
    ];
    for (const [query, param] of cases) {
      expectInvalidFilter(await list(query, tokens.supA), param, query);
    }

    const teamMsg = await list("?teamId=abc", tokens.supA);
    expect(teamMsg.body.error.message).toBe("teamId must be a positive integer");
    const statusMsg = await list("?status=Overdue", tokens.supA);
    expect(statusMsg.body.error.message).toBe("status must be one of: Submitted, Submitted late, Reviewed");
  });

  it("TEST-12-05: out-of-scope and out-of-range ids are 404 with no data, never 500", async () => {
    // Positive control: supervisor A is assigned to Alpha.
    expect(await okIds(`?teamId=${teams.Alpha}`)).toHaveLength(3);
    expect(await okIds(`?milestoneId=${milestones.A}`)).toEqual([subs.A2, subs.A1]);

    const missingTeam = (await getPrisma().team.aggregate({ _max: { id: true } }))._max.id! + 1000;
    for (const query of [`?teamId=${teams.Alpha}`, `?milestoneId=${milestones.A}`, `?teamId=${missingTeam}`]) {
      expectNotFound(await list(query, tokens.supB), `supervisor B ${query}`);
    }
    // Without filters supervisor B sees Gamma only.
    expect(await okIds("", tokens.supB)).toEqual([subs.C1]);

    for (const param of ["teamId", "milestoneId"]) {
      for (const value of ["2147483647", "2147483648", "99999999999999999999"]) {
        expectNotFound(await list(`?${param}=${value}`, tokens.supA), `${param}=${value}`);
      }
    }
    expectInvalidFilter(await list("?teamId=2147483648&status=Overdue", tokens.supA), "status", "INT4 + bad status");
  });

  it("TEST-12-06: 401 without a valid token, 403 for a student even with filters", async () => {
    expect((await list("", tokens.supA)).status).toBe(200);

    for (const query of ["", `?teamId=${teams.Alpha}`, "?status=Overdue"]) {
      const res = await list(query, tokens.student1);
      expect(res.status, query).toBe(403);
      expect(res.body, query).toEqual({ error: { code: "FORBIDDEN", message: "Forbidden" } });
    }

    for (const token of [undefined, "not-a-token"]) {
      const res = await list("", token);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHENTICATED");
      expect(res.body.submissions).toBeUndefined();
    }
  });

  it("TEST-12-09: empty, repeated and bracket parameters are rejected (PR #87 note 1)", async () => {
    const cases: Array<[string, string]> = [
      ["?teamId=", "teamId"],
      ["?milestoneId=", "milestoneId"],
      ["?status=", "status"],
      ["?teamId", "teamId"],
      ["?teamId=&status=", "teamId"],
      [`?teamId=${teams.Alpha}&teamId=${teams.Alpha}`, "teamId"],
      [`?teamId=${teams.Alpha}&teamId=${teams.Beta}`, "teamId"],
      [`?teamId[]=${teams.Alpha}`, "teamId"],
      [`?milestoneId[a]=${milestones.A}`, "milestoneId"],
      ["?status[a]=Reviewed", "status"],
      ["?status=Reviewed&status=Submitted", "status"],
    ];
    for (const [query, param] of cases) {
      expectInvalidFilter(await list(query, tokens.supA), param, query);
    }
  });

  it("TEST-12-10: isLatest is computed over all versions, not only the rows the status filter keeps (PR #87 note 2)", async () => {
    for (const query of ["?status=Reviewed", `?milestoneId=${milestones.A}&status=Reviewed`]) {
      const res = await list(query, tokens.supA);
      expect(res.status, query).toBe(200);
      const rows = res.body.submissions as Row[];
      expect(rows.map((r) => r.id), query).toEqual([subs.A1]);
      expect(rows[0].isLatest, query).toBe(false);
      expect(rows[0].status, query).toBe("Reviewed");
    }
    const late = await list(`?milestoneId=${milestones.A}&status=Submitted%20late`, tokens.supA);
    expect((late.body.submissions as Row[]).map((r) => [r.id, r.isLatest])).toEqual([[subs.A2, true]]);
  });
});
