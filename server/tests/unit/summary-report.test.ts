import { describe, it, expect } from "vitest";
import * as validation from "../../src/utils/validation.js";

// F-11 (contract docs/sprints/sprint-3/F-11-summary-report.md v0.2). Looked up from the module object so that
// this file still type-checks before the helpers exist; at RED this test fails at run time.
type Status = "Not submitted" | "Overdue" | "Submitted" | "Submitted late" | "Reviewed";
interface TeamReportInput {
  teamId: number;
  teamName: string;
  statuses: Status[];
  lateSubmissions: number;
  releasedScores: number[];
}

const mod = validation as Record<string, unknown>;
const averageScore = (scores: number[]) => (mod.averageScore as (s: number[]) => number | null)(scores);
const buildSummaryReport = (inputs: TeamReportInput[]) =>
  (mod.buildSummaryReport as (i: TeamReportInput[]) => {
    teams: Array<Record<string, unknown>>;
    totals: Record<string, unknown>;
  })(inputs);

describe("F-11 summary report helpers", () => {
  it("TEST-11-10: averages round half up to one decimal place, and totals are sums with the average over all grades", () => {
    expect(averageScore([70, 85])).toBe(77.5);
    expect(averageScore([70, 80, 81])).toBe(77);
    expect(averageScore([70, 70, 71])).toBe(70.3);
    expect(averageScore([0, 1])).toBe(0.5);
    expect(averageScore([100])).toBe(100);
    expect(averageScore([1, 1, 2])).toBe(1.3);
    expect(averageScore([0, 0, 1])).toBe(0.3);
    expect(averageScore([])).toBeNull();

    const report = buildSummaryReport([
      {
        teamId: 1,
        teamName: "Alpha",
        statuses: ["Not submitted", "Overdue", "Submitted", "Submitted late", "Reviewed", "Reviewed"],
        lateSubmissions: 3,
        releasedScores: [70, 85],
      },
      { teamId: 2, teamName: "Beta", statuses: ["Submitted"], lateSubmissions: 0, releasedScores: [40] },
      { teamId: 3, teamName: "Empty", statuses: [], lateSubmissions: 0, releasedScores: [] },
    ]);

    expect(report.teams).toEqual([
      {
        teamId: 1,
        teamName: "Alpha",
        milestoneCount: 6,
        statusCounts: { "Not submitted": 1, Overdue: 1, Submitted: 1, "Submitted late": 1, Reviewed: 2 },
        lateSubmissions: 3,
        releasedGradeCount: 2,
        averageReleasedGrade: 77.5,
      },
      {
        teamId: 2,
        teamName: "Beta",
        milestoneCount: 1,
        statusCounts: { "Not submitted": 0, Overdue: 0, Submitted: 1, "Submitted late": 0, Reviewed: 0 },
        lateSubmissions: 0,
        releasedGradeCount: 1,
        averageReleasedGrade: 40,
      },
      {
        teamId: 3,
        teamName: "Empty",
        milestoneCount: 0,
        statusCounts: { "Not submitted": 0, Overdue: 0, Submitted: 0, "Submitted late": 0, Reviewed: 0 },
        lateSubmissions: 0,
        releasedGradeCount: 0,
        averageReleasedGrade: null,
      },
    ]);
    // Mean of all released grades (70, 85, 40) = 65, not the mean of team means (58.75).
    expect(report.totals).toEqual({
      milestoneCount: 7,
      statusCounts: { "Not submitted": 1, Overdue: 1, Submitted: 2, "Submitted late": 1, Reviewed: 2 },
      lateSubmissions: 3,
      releasedGradeCount: 3,
      averageReleasedGrade: 65,
    });

    expect(buildSummaryReport([]).totals).toEqual({
      milestoneCount: 0,
      statusCounts: { "Not submitted": 0, Overdue: 0, Submitted: 0, "Submitted late": 0, Reviewed: 0 },
      lateSubmissions: 0,
      releasedGradeCount: 0,
      averageReleasedGrade: null,
    });
  });
});
