import { render, screen, fireEvent, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "../src/App.js";

// F-11 Supervisor Summary Report UI (contract docs/sprints/sprint-3/F-11-summary-report.md v0.2).

type MockResponse = { status: number; body?: unknown };
type Handler = (url: string, init?: RequestInit) => MockResponse | undefined;

const student = { id: 1, name: "Student One", email: "student1@cpms.test", role: "STUDENT" };
const supervisor = { id: 7, name: "Supervisor One", email: "supervisor1@cpms.test", role: "SUPERVISOR" };

const alphaRow = {
  teamId: 1,
  teamName: "Team Alpha",
  milestoneCount: 5,
  statusCounts: { "Not submitted": 1, Overdue: 0, Submitted: 1, "Submitted late": 2, Reviewed: 1 },
  lateSubmissions: 3,
  releasedGradeCount: 2,
  averageReleasedGrade: 77.5,
};
const betaRow = {
  teamId: 2,
  teamName: "Team Beta",
  milestoneCount: 2,
  statusCounts: { "Not submitted": 0, Overdue: 2, Submitted: 0, "Submitted late": 0, Reviewed: 0 },
  lateSubmissions: 0,
  releasedGradeCount: 0,
  averageReleasedGrade: null,
};
const report = {
  generatedAt: "2026-12-09T03:00:00.000Z",
  teams: [alphaRow, betaRow],
  totals: {
    milestoneCount: 7,
    statusCounts: { "Not submitted": 1, Overdue: 2, Submitted: 1, "Submitted late": 2, Reviewed: 1 },
    lateSubmissions: 3,
    releasedGradeCount: 2,
    averageReleasedGrade: 77,
  },
};
const emptyReport = {
  generatedAt: "2026-12-09T03:00:00.000Z",
  teams: [],
  totals: {
    milestoneCount: 0,
    statusCounts: { "Not submitted": 0, Overdue: 0, Submitted: 0, "Submitted late": 0, Reviewed: 0 },
    lateSubmissions: 0,
    releasedGradeCount: 0,
    averageReleasedGrade: null,
  },
};

const COLUMNS = [
  "Team",
  "Milestones",
  "Not submitted",
  "Overdue",
  "Submitted",
  "Submitted late",
  "Reviewed",
  "Late submissions",
  "Average released grade",
];

function mockApi(me: object, handler: Handler) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    const res =
      handler(url, init) ??
      (url.includes("/api/auth/me") ? { status: 200, body: { user: me } } : { status: 200, body: { status: "ok" } });
    return Promise.resolve({
      ok: res.status >= 200 && res.status < 300,
      status: res.status,
      json: async () => res.body,
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function startAt(path: string) {
  sessionStorage.setItem("cpms_token", "test-token");
  window.history.pushState({}, "Test", path);
}

function cellTexts(row: HTMLElement): string[] {
  return Array.from(row.querySelectorAll("th, td")).map((c) => c.textContent?.trim() ?? "");
}

describe("F-11 Summary Report UI", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("TEST-11-07: shows every column, team rows, '—' for no released grade, totals, cards and the empty state", async () => {
    const fetchMock = mockApi(supervisor, (url) => {
      if (url.endsWith("/api/teams")) return { status: 200, body: { teams: [] } };
      if (url.endsWith("/api/reports/summary")) return { status: 200, body: report };
      return undefined;
    });
    startAt("/supervisor");
    render(<App />);

    fireEvent.click(await screen.findByRole("link", { name: "Summary report" }));
    const table = await screen.findByRole("table", { name: /summary report/i });
    expect(window.location.pathname).toBe("/supervisor/report");
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/api/reports/summary"))).toBe(true);

    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent?.trim())).toEqual(COLUMNS);
    const rows = within(table).getAllByRole("row");
    // header, two teams, totals
    expect(rows).toHaveLength(4);
    expect(cellTexts(rows[1])).toEqual(["Team Alpha", "5", "1", "0", "1", "2", "1", "3", "77.5 (2 released)"]);
    expect(cellTexts(rows[2])).toEqual(["Team Beta", "2", "0", "2", "0", "0", "0", "0", "— (0 released)"]);
    expect(cellTexts(rows[3])).toEqual(["Totals", "7", "1", "2", "1", "2", "1", "3", "77.0 (2 released)"]);

    // Card view (shown below 768 px by CSS): one card per team plus totals, same values.
    const alphaCard = screen.getByRole("region", { name: "Team Alpha" });
    expect(within(alphaCard).getByText("Average released grade")).toBeInTheDocument();
    expect(within(alphaCard).getByText("77.5 (2 released)")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Team Beta" })).getByText("— (0 released)")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Totals" })).getByText("77.0 (2 released)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to dashboard" })).toHaveAttribute("href", "/supervisor");
  });

  it("TEST-11-07: a supervisor without teams sees the empty state and no table", async () => {
    const fetchMock = mockApi(supervisor, (url) =>
      url.endsWith("/api/reports/summary") ? { status: 200, body: emptyReport } : undefined
    );
    startAt("/supervisor/report");
    render(<App />);

    // Positive control: the report page itself is shown (the dashboard has the same empty-state text).
    expect(await screen.findByRole("heading", { name: "Summary report" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/supervisor/report");
    expect(await screen.findByText("You are not assigned to any team yet.")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/api/reports/summary"))).toBe(true);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("TEST-11-07: a server error is shown as an alert, and 401 ends the session", async () => {
    mockApi(supervisor, (url) =>
      url.endsWith("/api/reports/summary")
        ? { status: 500, body: { error: { code: "INTERNAL_ERROR", message: "Unexpected server error" } } }
        : undefined
    );
    startAt("/supervisor/report");
    const { unmount } = render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Unexpected server error");
    unmount();

    sessionStorage.clear();
    mockApi(supervisor, (url) =>
      url.endsWith("/api/reports/summary")
        ? { status: 401, body: { error: { code: "UNAUTHENTICATED", message: "Authentication required" } } }
        : undefined
    );
    startAt("/supervisor/report");
    render(<App />);
    expect(await screen.findByRole("button", { name: "Log in" })).toBeInTheDocument();
    expect(sessionStorage.getItem("cpms_token")).toBeNull();
  });

  it("TEST-11-07: the student dashboard has no report link and the report route sends a student back", async () => {
    const fetchMock = mockApi(student, (url) => {
      if (url.endsWith("/api/teams")) return { status: 200, body: { teams: [] } };
      return undefined;
    });
    startAt("/supervisor/report");
    render(<App />);

    expect(await screen.findByText(/Welcome, Student One/)).toBeInTheDocument();
    expect(window.location.pathname).toBe("/student");
    expect(screen.queryByRole("link", { name: "Summary report" })).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/reports"))).toBe(false);
  });
});
