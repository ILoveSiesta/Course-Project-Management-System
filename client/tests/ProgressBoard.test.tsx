import { render, screen, within, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "../src/App.js";

// F-10 Progress Board UI (contract docs/sprints/sprint-3/F-10-progress-board.md v0.2).

type MockResponse = { status: number; body?: unknown };

const student1 = { id: 1, name: "Student One", email: "student1@cpms.test", role: "STUDENT" };
const supervisor1 = { id: 7, name: "Supervisor One", email: "supervisor1@cpms.test", role: "SUPERVISOR" };

function startAt(path: string) {
  sessionStorage.setItem("cpms_token", "test-token");
  window.history.pushState({}, "Test", path);
}

function stubFetch(routes: (url: string) => MockResponse) {
  const fetchMock = vi.fn((url: string) => {
    const res = routes(url);
    return Promise.resolve({
      ok: res.status >= 200 && res.status < 300,
      status: res.status,
      json: async () => res.body,
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("F-10 Progress Board UI", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("TEST-10-06: student board renders 5 BR-12 status groups with counts, milestone links, and unassigned empty state", async () => {
    stubFetch((url) => {
      if (url.includes("/api/auth/me")) return { status: 200, body: { user: student1 } };
      if (url.endsWith("/api/board")) {
        return {
          status: 200,
          body: {
            generatedAt: "2026-12-01T03:00:00.000Z",
            columns: [
              { key: "M1 Not Sub", title: "M1 Not Sub", firstDeadline: "2026-12-10T16:59:00.000Z" },
              { key: "M2 Overdue", title: "M2 Overdue", firstDeadline: "2026-11-20T16:59:00.000Z" },
              { key: "M3 Sub", title: "M3 Sub", firstDeadline: "2026-12-12T16:59:00.000Z" },
              { key: "M4 Late", title: "M4 Late", firstDeadline: "2026-11-25T16:59:00.000Z" },
              { key: "M5 Reviewed", title: "M5 Reviewed", firstDeadline: "2026-12-05T16:59:00.000Z" },
            ],
            teams: [
              {
                id: 1,
                name: "Team Alpha",
                milestones: [
                  { id: 101, title: "M1 Not Sub", deadline: "2026-12-10T16:59:00.000Z", status: "Not submitted", columnKey: "M1 Not Sub" },
                  { id: 102, title: "M2 Overdue", deadline: "2026-11-20T16:59:00.000Z", status: "Overdue", columnKey: "M2 Overdue" },
                  { id: 103, title: "M3 Sub", deadline: "2026-12-12T16:59:00.000Z", status: "Submitted", columnKey: "M3 Sub" },
                  { id: 104, title: "M4 Late", deadline: "2026-11-25T16:59:00.000Z", status: "Submitted late", columnKey: "M4 Late" },
                  { id: 105, title: "M5 Reviewed", deadline: "2026-12-05T16:59:00.000Z", status: "Reviewed", columnKey: "M5 Reviewed" },
                ],
              },
            ],
          },
        };
      }
      if (url.endsWith("/api/milestones/101")) {
        return {
          status: 200,
          body: {
            milestone: {
              id: 101,
              teamId: 1,
              title: "M1 Not Sub",
              description: null,
              deadline: "2026-12-10T16:59:00.000Z",
              createdAt: "2026-11-01T00:00:00.000Z",
              createdBy: { id: 7, name: "Supervisor One" },
              status: "Not submitted",
            },
          },
        };
      }
      if (url.endsWith("/api/teams/1")) {
        return { status: 200, body: { team: { id: 1, name: "Team Alpha", members: [], supervisors: [] } } };
      }
      if (url.endsWith("/api/milestones/101/submissions")) return { status: 200, body: { submissions: [] } };
      if (url.endsWith("/api/milestones/101/grade")) return { status: 200, body: { grade: null, released: false, releasedAt: null } };
      return { status: 200, body: { status: "ok" } };
    });

    startAt("/student/board");
    const { unmount } = render(<App />);

    expect(await screen.findByText("Team Alpha")).toBeInTheDocument();

    const expectedOrder = ["Not submitted", "Overdue", "Submitted", "Submitted late", "Reviewed"];
    const groupHeadings = screen
      .getAllByRole("heading", { level: 3 })
      .filter((h) => expectedOrder.some((s) => h.textContent?.startsWith(s)));
    expect(groupHeadings).toHaveLength(5);
    expect(groupHeadings.map((h) => h.textContent?.replace(/\s*\(\d+\)\s*$/, "").trim())).toEqual(expectedOrder);
    for (const h of groupHeadings) {
      expect(h.textContent).toContain("(1)");
    }

    const link101 = screen.getByRole("link", { name: "M1 Not Sub" });
    expect(link101).toHaveAttribute("href", "/student/milestones/101");
    expect(screen.getByRole("link", { name: "M2 Overdue" })).toHaveAttribute("href", "/student/milestones/102");
    expect(screen.getByRole("link", { name: "M3 Sub" })).toHaveAttribute("href", "/student/milestones/103");
    expect(screen.getByRole("link", { name: "M4 Late" })).toHaveAttribute("href", "/student/milestones/104");
    expect(screen.getByRole("link", { name: "M5 Reviewed" })).toHaveAttribute("href", "/student/milestones/105");

    // AC-10-06: selecting a card navigates to the milestone detail page
    fireEvent.click(link101);
    expect(await screen.findByRole("heading", { name: "M1 Not Sub" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/student/milestones/101");
    unmount();

    // Empty team state (v0.2 exact wording) with positive control that we are on /student/board
    stubFetch((url) => {
      if (url.includes("/api/auth/me")) return { status: 200, body: { user: student1 } };
      if (url.endsWith("/api/board")) {
        return { status: 200, body: { generatedAt: "2026-12-01T03:00:00.000Z", columns: [], teams: [] } };
      }
      return { status: 200, body: { status: "ok" } };
    });

    startAt("/student/board");
    const emptyView = render(<App />);
    expect(await screen.findByRole("heading", { name: "Progress board" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/student/board");
    expect(await screen.findByText("You are not assigned to a team yet.")).toBeInTheDocument();
    emptyView.unmount();

    // Error state (500 -> alert shown on /student/board)
    stubFetch((url) => {
      if (url.includes("/api/auth/me")) return { status: 200, body: { user: student1 } };
      if (url.endsWith("/api/board")) {
        return { status: 500, body: { error: { code: "INTERNAL_ERROR", message: "Unexpected server error" } } };
      }
      return { status: 200, body: { status: "ok" } };
    });

    startAt("/student/board");
    const errView = render(<App />);
    expect(await screen.findByRole("heading", { name: "Progress board" })).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("Unexpected server error");
    errView.unmount();

    // 401 -> clears token and redirects to /login
    stubFetch((url) => {
      if (url.includes("/api/auth/me")) return { status: 200, body: { user: student1 } };
      if (url.endsWith("/api/board")) {
        return { status: 401, body: { error: { code: "UNAUTHENTICATED", message: "Authentication required" } } };
      }
      return { status: 200, body: { status: "ok" } };
    });

    startAt("/student/board");
    render(<App />);
    expect(await screen.findByText("Your session has ended. Please log in again.")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
    expect(sessionStorage.getItem("cpms_token")).toBeNull();
  });

  it("TEST-10-07: supervisor board renders teams x milestones matrix with '—', 'No milestones yet', and milestone links", async () => {
    stubFetch((url) => {
      if (url.includes("/api/auth/me")) return { status: 200, body: { user: supervisor1 } };
      if (url.endsWith("/api/board")) {
        return {
          status: 200,
          body: {
            generatedAt: "2026-12-01T03:00:00.000Z",
            columns: [
              { key: "SRS draft", title: "SRS draft", firstDeadline: "2026-12-02T16:59:00.000Z" },
              { key: "Prototype", title: "Prototype", firstDeadline: "2026-12-10T16:59:00.000Z" },
            ],
            teams: [
              {
                id: 1,
                name: "Team Alpha",
                milestones: [
                  { id: 10, title: "SRS draft", deadline: "2026-12-02T16:59:00.000Z", status: "Reviewed", columnKey: "SRS draft" },
                  { id: 11, title: "Prototype", deadline: "2026-12-10T16:59:00.000Z", status: "Not submitted", columnKey: "Prototype" },
                ],
              },
              {
                id: 2,
                name: "Team Beta",
                milestones: [
                  { id: 20, title: "SRS draft", deadline: "2026-12-02T16:59:00.000Z", status: "Submitted late", columnKey: "SRS draft" },
                ],
              },
              {
                id: 3,
                name: "Team Gamma",
                milestones: [],
              },
            ],
          },
        };
      }
      if (url.endsWith("/api/milestones/20")) {
        return {
          status: 200,
          body: {
            milestone: {
              id: 20,
              teamId: 2,
              title: "SRS draft",
              description: null,
              deadline: "2026-12-02T16:59:00.000Z",
              createdAt: "2026-11-01T00:00:00.000Z",
              createdBy: { id: 7, name: "Supervisor One" },
              status: "Submitted late",
            },
          },
        };
      }
      if (url.endsWith("/api/milestones/20/submissions")) return { status: 200, body: { submissions: [] } };
      if (url.endsWith("/api/milestones/20/grade")) return { status: 200, body: { grade: null, released: false, releasedAt: null } };
      return { status: 200, body: { status: "ok" } };
    });

    startAt("/supervisor/board");
    const { unmount } = render(<App />);

    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row");
    // Header + 3 team rows
    expect(rows).toHaveLength(4);
    expect(within(rows[0]).getByText("SRS draft")).toBeInTheDocument();
    expect(within(rows[0]).getByText("Prototype")).toBeInTheDocument();

    // Alpha row: Reviewed -> /supervisor/milestones/10, Not submitted -> /supervisor/milestones/11
    expect(within(rows[1]).getByText("Team Alpha")).toBeInTheDocument();
    const alphaLinks = within(rows[1]).getAllByRole("link");
    expect(alphaLinks.find((l) => l.getAttribute("href") === "/supervisor/milestones/10")).toHaveTextContent("Reviewed");
    expect(alphaLinks.find((l) => l.getAttribute("href") === "/supervisor/milestones/11")).toHaveTextContent("Not submitted");

    // Beta row: Submitted late -> /supervisor/milestones/20 and "—" in Prototype cell
    expect(within(rows[2]).getByText("Team Beta")).toBeInTheDocument();
    const betaLink = within(rows[2]).getByRole("link", { name: "Submitted late" });
    expect(betaLink).toHaveAttribute("href", "/supervisor/milestones/20");
    expect(within(rows[2]).getByText("—")).toBeInTheDocument();

    // Column headers keep the full title in a title attribute (v0.6, #133: long titles are clamped to 3 lines)
    expect(within(rows[0]).getByText("SRS draft").closest("th")).toHaveAttribute("title", "SRS draft");
    expect(within(rows[0]).getByText("Prototype").closest("th")).toHaveAttribute("title", "Prototype");

    // Gamma row (v0.6, #133): "No milestones yet" sits in the sticky row header, "—" in every milestone column
    const gammaHeader = within(rows[3]).getByRole("rowheader");
    expect(gammaHeader).toHaveTextContent("Team Gamma");
    expect(within(gammaHeader).getByText("No milestones yet")).toBeInTheDocument();
    const gammaCells = within(rows[3]).getAllByRole("cell");
    expect(gammaCells).toHaveLength(2);
    gammaCells.forEach((cell) => expect(cell).toHaveTextContent("—"));

    // AC-10-06: clicking badge navigates to /supervisor/milestones/20
    fireEvent.click(betaLink);
    expect(await screen.findByRole("heading", { name: "SRS draft" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/supervisor/milestones/20");
    unmount();

    // Empty supervisor state with positive control that we are on /supervisor/board
    stubFetch((url) => {
      if (url.includes("/api/auth/me")) return { status: 200, body: { user: supervisor1 } };
      if (url.endsWith("/api/board")) {
        return { status: 200, body: { generatedAt: "2026-12-01T03:00:00.000Z", columns: [], teams: [] } };
      }
      return { status: 200, body: { status: "ok" } };
    });

    startAt("/supervisor/board");
    const emptyView = render(<App />);
    expect(await screen.findByRole("heading", { name: "Progress board" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/supervisor/board");
    expect(await screen.findByText("You are not assigned to any team yet.")).toBeInTheDocument();
    emptyView.unmount();

    // Error state (500 -> alert shown on /supervisor/board)
    stubFetch((url) => {
      if (url.includes("/api/auth/me")) return { status: 200, body: { user: supervisor1 } };
      if (url.endsWith("/api/board")) {
        return { status: 500, body: { error: { code: "INTERNAL_ERROR", message: "Unexpected server error" } } };
      }
      return { status: 200, body: { status: "ok" } };
    });

    startAt("/supervisor/board");
    const errView = render(<App />);
    expect(await screen.findByRole("heading", { name: "Progress board" })).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("Unexpected server error");
    errView.unmount();

    // 401 -> clears token and redirects to /login
    stubFetch((url) => {
      if (url.includes("/api/auth/me")) return { status: 200, body: { user: supervisor1 } };
      if (url.endsWith("/api/board")) {
        return { status: 401, body: { error: { code: "UNAUTHENTICATED", message: "Authentication required" } } };
      }
      return { status: 200, body: { status: "ok" } };
    });

    startAt("/supervisor/board");
    render(<App />);
    expect(await screen.findByText("Your session has ended. Please log in again.")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
    expect(sessionStorage.getItem("cpms_token")).toBeNull();
  });
});
