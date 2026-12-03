import { getPrisma } from "../prisma.js";
import { AuthenticatedUser } from "../middleware/auth.js";
import { deriveMilestoneStatus, MilestoneStatus } from "../utils/validation.js";
import { milestoneInclude, scopeFilter } from "./teams.service.js";

export interface BoardColumn {
  key: string;
  title: string;
  firstDeadline: string;
}

export interface BoardMilestone {
  id: number;
  title: string;
  deadline: string;
  status: MilestoneStatus;
  columnKey: string;
}

export interface BoardTeam {
  id: number;
  name: string;
  milestones: BoardMilestone[];
}

export interface BoardResponse {
  generatedAt: string;
  columns: BoardColumn[];
  teams: BoardTeam[];
}

// F-10 (FR-21): read-only progress board in one query (no N+1) using one `now` and F-09's deriveMilestoneStatus.
export async function getBoard(user: AuthenticatedUser): Promise<BoardResponse> {
  const teams = await getPrisma().team.findMany({
    where: scopeFilter(user),
    orderBy: { name: "asc" },
    include: {
      milestones: {
        include: milestoneInclude,
        orderBy: [{ deadline: "asc" }, { id: "asc" }],
      },
    },
  });

  const now = new Date();
  const columnDeadlines = new Map<string, Date>();

  const boardTeams: BoardTeam[] = teams.map((team) => ({
    id: team.id,
    name: team.name,
    milestones: team.milestones.map((m) => {
      const latest = m.submissions[0];
      const status = deriveMilestoneStatus({
        deadline: m.deadline,
        now,
        latestSubmission: latest
          ? { daysLate: latest.daysLate, feedbackCount: latest._count.feedback }
          : null,
      });

      const prevEarliest = columnDeadlines.get(m.title);
      if (!prevEarliest || m.deadline.getTime() < prevEarliest.getTime()) {
        columnDeadlines.set(m.title, m.deadline);
      }

      return {
        id: m.id,
        title: m.title,
        deadline: m.deadline.toISOString(),
        status,
        columnKey: m.title,
      };
    }),
  }));

  const columns: BoardColumn[] = Array.from(columnDeadlines.entries())
    .sort(([titleA, dateA], [titleB, dateB]) => {
      const diff = dateA.getTime() - dateB.getTime();
      return diff !== 0 ? diff : titleA.localeCompare(titleB);
    })
    .map(([title, firstDeadline]) => ({
      key: title,
      title,
      firstDeadline: firstDeadline.toISOString(),
    }));

  return {
    generatedAt: now.toISOString(),
    columns,
    teams: boardTeams,
  };
}
