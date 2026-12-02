import { getPrisma } from "../prisma.js";
import { AuthenticatedUser } from "../middleware/auth.js";
import { buildSummaryReport } from "../utils/validation.js";
import { milestoneInclude, milestoneStatus, scopeFilter } from "./teams.service.js";

// F-11 (FR-22): summary report of the caller's assigned teams. Role is checked by requireRole("SUPERVISOR").
// Two queries whatever the number of teams (contract §2.4): the teams with their milestones (latest version for
// the F-09 status, grade score), and the late versions grouped by milestone. Submission has no teamId column,
// so late counts are grouped by milestoneId and added up per team through the milestones already loaded.
export async function getSummaryReport(user: AuthenticatedUser) {
  const prisma = getPrisma();
  const scope = scopeFilter(user);
  const now = new Date();

  const [teams, lateByMilestone] = await Promise.all([
    prisma.team.findMany({
      where: scope,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        milestones: {
          select: {
            id: true,
            deadline: true,
            gradesReleasedAt: true,
            submissions: milestoneInclude.submissions,
            grade: { select: { score: true } },
          },
        },
      },
    }),
    prisma.submission.groupBy({
      by: ["milestoneId"],
      where: { daysLate: { gt: 0 }, milestone: { team: scope } },
      _count: { _all: true },
    }),
  ]);

  const lateCount = new Map(lateByMilestone.map((g) => [g.milestoneId, g._count._all]));

  const report = buildSummaryReport(
    teams.map((team) => ({
      teamId: team.id,
      teamName: team.name,
      statuses: team.milestones.map((m) => milestoneStatus(m, now)),
      lateSubmissions: team.milestones.reduce((sum, m) => sum + (lateCount.get(m.id) ?? 0), 0),
      // BR-11: only grades of milestones whose grades were released count.
      releasedScores: team.milestones.flatMap((m) => (m.gradesReleasedAt && m.grade ? [m.grade.score] : [])),
    }))
  );

  return { generatedAt: now.toISOString(), ...report };
}
