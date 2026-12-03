import { Prisma } from "@prisma/client";
import { getPrisma } from "../prisma.js";
import { AuthenticatedUser } from "../middleware/auth.js";
import { HttpError, notFound } from "../utils/httpError.js";
import { SubmissionFilters, VersionStatus, deriveVersionStatus, parseSubmissionFilters } from "../utils/validation.js";
import {
  buildRevisionHistory,
  calculateDaysLate,
  isWithinLateWindow,
  parseHistoryOrder,
  validateSubmissionInput,
} from "../utils/submissionValidation.js";
import { scopeFilter } from "./teams.service.js";
import { feedbackInclude, toFeedbackDto } from "./feedback.service.js";

// Each version carries its feedback, oldest first (F-04, FR-17).
const submissionInclude = {
  submittedBy: { select: { id: true, name: true } },
  feedback: { include: feedbackInclude, orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
} satisfies Prisma.SubmissionInclude;

type SubmissionWithSubmitter = Prisma.SubmissionGetPayload<{ include: typeof submissionInclude }>;

function toSubmissionDto(s: SubmissionWithSubmitter) {
  return {
    id: s.id,
    milestoneId: s.milestoneId,
    version: s.version,
    title: s.title,
    description: s.description,
    link: s.link,
    submittedAt: s.submittedAt.toISOString(),
    daysLate: s.daysLate,
    submittedBy: s.submittedBy,
    feedback: s.feedback.map(toFeedbackDto),
  };
}

async function findMilestoneInScope(user: AuthenticatedUser, milestoneId: number) {
  const milestone = await getPrisma().milestone.findFirst({
    where: { id: milestoneId, team: scopeFilter(user) },
    include: { team: true },
  });
  if (!milestone) throw notFound();
  return milestone;
}

export async function listSubmissions(user: AuthenticatedUser, milestoneId: number) {
  await findMilestoneInScope(user, milestoneId);

  const submissions = await getPrisma().submission.findMany({
    where: { milestoneId },
    include: submissionInclude,
    orderBy: { version: "asc" },
  });

  return submissions.map(toSubmissionDto);
}

// Student submits or resubmits work for a milestone of their own team (BR-01, BR-05, BR-06, BR-07, BR-08).
export async function createSubmission(user: AuthenticatedUser, milestoneId: number, body: unknown) {
  // Scope check before validation: student can only submit to milestones of own team.
  // If milestone not found or not own team -> 404 (no disclosure).
  const ownMilestone = await getPrisma().milestone.findFirst({
    where: {
      id: milestoneId,
      team: { memberships: { some: { studentId: user.id } } },
    },
  });
  if (!ownMilestone) throw notFound();

  // Field validation (throws 400 VALIDATION_ERROR with details if invalid)
  const input = validateSubmissionInput(body);

  // Concurrency safe transaction: lock milestone row to serialize parallel submissions (NFR-06)
  return await getPrisma().$transaction(async (tx) => {
    const [locked] = await tx.$queryRaw<Array<{ id: number; deadline: Date }>>`
      SELECT id, deadline FROM "Milestone" WHERE id = ${milestoneId} FOR UPDATE
    `;
    if (!locked) throw notFound();

    // BR-01 / BR-14 (F-13): re-check membership under FOR SHARE inside the locked transaction so an
    // in-flight submission cannot succeed after a concurrent removal, and a removal waits for a
    // submission that has already passed this check.
    const member = await tx.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM "TeamMembership"
      WHERE "studentId" = ${user.id} AND "teamId" = ${ownMilestone.teamId}
      FOR SHARE
    `;
    if (member.length === 0) throw notFound();

    const existingCount = await tx.submission.count({
      where: { milestoneId },
    });

    if (existingCount >= 3) {
      throw new HttpError(409, "VERSION_LIMIT_REACHED", "Maximum of 3 versions reached for this milestone");
    }

    // BR-05 rev. (CHG-03): checked after the version limit, against the deadline read under the row lock,
    // so a deadline extended by F-05 (BR-13) moves the window. The same `now` is used for daysLate.
    const now = new Date();
    const deadline = new Date(locked.deadline);
    if (!isWithinLateWindow(now, deadline)) {
      throw new HttpError(409, "SUBMISSION_WINDOW_CLOSED", "Late submissions are accepted up to 7 days after the deadline");
    }

    const nextVersion = existingCount + 1;
    const daysLate = calculateDaysLate(now, deadline);

    const created = await tx.submission.create({
      data: {
        milestoneId,
        submittedById: user.id,
        version: nextVersion,
        title: input.title,
        description: input.description,
        link: input.link,
        submittedAt: now,
        daysLate,
      },
      include: submissionInclude,
    });

    return toSubmissionDto(created);
  });
}

export async function getSubmission(user: AuthenticatedUser, submissionId: number) {
  const submission = await getPrisma().submission.findFirst({
    where: {
      id: submissionId,
      milestone: { team: scopeFilter(user) },
    },
    include: submissionInclude,
  });

  if (!submission) throw notFound();
  return toSubmissionDto(submission);
}

// F-07 (FR-15): dedicated read-only revision history in one query (scope checked before query validation).
export async function getRevisionHistory(user: AuthenticatedUser, milestoneId: number, rawOrder: unknown) {
  const milestone = await getPrisma().milestone.findFirst({
    where: { id: milestoneId, team: scopeFilter(user) },
    include: {
      team: { select: { name: true } },
      submissions: {
        include: submissionInclude,
        orderBy: { version: "asc" },
      },
    },
  });
  if (!milestone) throw notFound();

  const order = parseHistoryOrder(rawOrder);
  const milestoneSummary = {
    id: milestone.id,
    teamId: milestone.teamId,
    teamName: milestone.team.name,
    title: milestone.title,
    description: milestone.description,
    deadline: milestone.deadline.toISOString(),
  };

  return buildRevisionHistory(milestoneSummary, milestone.submissions.map(toSubmissionDto), order);
}

// F-12 (FR-23): database condition for one version status (contract §2.4); same rules as deriveVersionStatus.
function versionStatusWhere(status: VersionStatus | undefined): Prisma.SubmissionWhereInput {
  if (status === "Reviewed") return { feedback: { some: {} } };
  if (status === "Submitted late") return { feedback: { none: {} }, daysLate: { gt: 0 } };
  if (status === "Submitted") return { feedback: { none: {} }, daysLate: { lte: 0 } };
  return {};
}

// F-12 (FR-23): every submission version of the caller's assigned teams, newest first, narrowed by the optional
// filters (AND). Role is checked by requireRole("SUPERVISOR"); format (400) is checked before scope (404).
export async function listSubmissionVersions(user: AuthenticatedUser, query: Record<string, unknown>) {
  const filters: SubmissionFilters = parseSubmissionFilters(query);
  if (filters.idOutOfRange) throw notFound();

  const prisma = getPrisma();
  const scope = scopeFilter(user);

  if (filters.teamId !== undefined) {
    const team = await prisma.team.findFirst({ where: { id: filters.teamId, ...scope }, select: { id: true } });
    if (!team) throw notFound();
  }
  if (filters.milestoneId !== undefined) {
    const milestone = await prisma.milestone.findFirst({
      where: { id: filters.milestoneId, team: scope },
      select: { id: true },
    });
    if (!milestone) throw notFound();
  }

  const rows = await prisma.submission.findMany({
    where: {
      milestone: {
        team: scope,
        ...(filters.teamId !== undefined ? { teamId: filters.teamId } : {}),
        ...(filters.milestoneId !== undefined ? { id: filters.milestoneId } : {}),
      },
      ...versionStatusWhere(filters.status),
    },
    select: {
      id: true,
      milestoneId: true,
      version: true,
      title: true,
      link: true,
      submittedAt: true,
      daysLate: true,
      submittedBy: { select: { id: true, name: true } },
      _count: { select: { feedback: true } },
      milestone: { select: { id: true, title: true, deadline: true, team: { select: { id: true, name: true } } } },
    },
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
  });

  // isLatest (contract v0.3 §2.4): max(version) over all versions of each milestone, not only the filtered rows.
  const milestoneIds = [...new Set(rows.map((r) => r.milestoneId))];
  const latest =
    milestoneIds.length === 0
      ? []
      : await prisma.submission.groupBy({
          by: ["milestoneId"],
          where: { milestoneId: { in: milestoneIds } },
          _max: { version: true },
        });
  const latestVersion = new Map(latest.map((g) => [g.milestoneId, g._max.version]));

  return rows.map((r) => ({
    id: r.id,
    version: r.version,
    isLatest: latestVersion.get(r.milestoneId) === r.version,
    title: r.title,
    link: r.link,
    submittedAt: r.submittedAt.toISOString(),
    daysLate: r.daysLate,
    submittedBy: r.submittedBy,
    feedbackCount: r._count.feedback,
    status: deriveVersionStatus({ daysLate: r.daysLate, feedbackCount: r._count.feedback }),
    team: { id: r.milestone.team.id, name: r.milestone.team.name },
    milestone: { id: r.milestone.id, title: r.milestone.title, deadline: r.milestone.deadline.toISOString() },
  }));
}
