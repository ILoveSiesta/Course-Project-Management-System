import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "../src/App.js";

// F-12 Submission filtering UI (contract docs/sprints/sprint-3/F-12-submission-filter.md v0.3).

type MockResponse = { status: number; body?: unknown };
type Handler = (url: string) => MockResponse | Promise<MockResponse> | undefined;

const supervisor = { id: 7, name: "Supervisor One", email: "supervisor1@cpms.test", role: "SUPERVISOR" };

const teams = [
  { id: 1, name: "Team Alpha", members: [], supervisors: [] },
  { id: 2, name: "Team Beta", members: [], supervisors: [] },
];
const alphaMilestones = [
  { id: 10, teamId: 1, title: "SRS draft", description: null, deadline: "2026-12-02T16:59:00.000Z", status: "Reviewed" },
  { id: 11, teamId: 1, title: "Design review", description: null, deadline: "2026-12-09T16:59:00.000Z", status: "Submitted" },
];

function row(overrides: Record<string, unknown>) {
  return {
    id: 31,
    version: 2,
    isLatest: true,
    title: "SRS draft v2",
    link: "https://example.com/srs-v2",
    submittedAt: "2026-12-03T02:10:00.000Z",
    daysLate: 1,
    submittedBy: { id: 3, name: "Student One" },
    feedbackCount: 0,
    status: "Submitted late",
    team: { id: 1, name: "Team Alpha" },
    milestone: { id: 10, title: "SRS draft", deadline: "2026-12-02T16:59:00.000Z" },
    ...overrides,
  };
}
const lateRow = row({});
const reviewedRow = row({ id: 30, version: 1, isLatest: false, title: "SRS draft v1", daysLate: 0, feedbackCount: 2, status: "Reviewed" });
const betaRow = row({
  id: 40,
  version: 1,
  title: "Beta plan",
  daysLate: 0,
  status: "Submitted",
  team: { id: 2, name: "Team Beta" },
  milestone: { id: 20, title: "Plan", deadline: "2026-12-09T16:59:00.000Z" },
});

const isListUrl = (url: string) => /\/api\/submissions(\?|$)/.test(url);
const queryOf = (url: string) => new URL(url, "http://localhost").searchParams;

function mockApi(handler: Handler) {
  const fetchMock = vi.fn(async (url: string) => {
    const res =
      (await handler(url)) ??
      (url.includes("/api/auth/me")
        ? { status: 200, body: { user: supervisor } }
        : url.endsWith("/api/teams")
          ? { status: 200, body: { teams } }
          : url.endsWith("/api/teams/1/milestones")
            ? { status: 200, body: { milestones: alphaMilestones } }
            : { status: 200, body: { status: "ok" } });
    return { ok: res.status >= 200 && res.status < 300, status: res.status, json: async () => res.body };
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

// Filters the mocked rows the way the API does (enough for these tests).
function listResponse(url: string): MockResponse {
  const q = queryOf(url);
  const rows = [lateRow, reviewedRow, betaRow].filter(
    (r) =>
      (!q.has("teamId") || String(r.team.id) === q.get("teamId")) &&
      (!q.has("milestoneId") || String(r.milestone.id) === q.get("milestoneId")) &&
      (!q.has("status") || r.status === q.get("status"))
  );
  return { status: 200, body: { submissions: rows } };
}

function listCalls(fetchMock: ReturnType<typeof mockApi>): string[] {
  return fetchMock.mock.calls.map(([url]) => String(url)).filter(isListUrl);
}

function startAt(path: string) {
  sessionStorage.setItem("cpms_token", "test-token");
  window.history.pushState({}, "Test", path);
}

async function cards(): Promise<HTMLElement[]> {
  const list = await screen.findByRole("list", { name: "Submissions" });
  return within(list).getAllByRole("listitem");
}

describe("F-12 Submission filtering UI", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("TEST-12-07: the dashboard link opens the unfiltered list and a card shows every field", async () => {
    const fetchMock = mockApi((url) => (isListUrl(url) ? listResponse(url) : undefined));
    startAt("/supervisor");
    render(<App />);

    fireEvent.click(await screen.findByRole("link", { name: "Submissions" }));
    expect(await screen.findByRole("heading", { name: "Submissions" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/supervisor/submissions");

    const items = await cards();
    expect(items).toHaveLength(3);
    expect(listCalls(fetchMock).map((u) => queryOf(u).toString())).toEqual([""]);

    const first = items[0];
    expect(within(first).getByText("Team Alpha")).toBeInTheDocument();
    expect(within(first).getByText("SRS draft")).toBeInTheDocument();
    expect(within(first).getByText("Version 2")).toBeInTheDocument();
    expect(within(first).getByText("Latest")).toBeInTheDocument();
    expect(within(first).getByText("SRS draft v2")).toBeInTheDocument();
    expect(within(first).getByText(/Student One/)).toBeInTheDocument();
    expect(within(first).getByText(/\(ICT\)/)).toBeInTheDocument();
    expect(within(first).getByText("Late (+1 d)")).toBeInTheDocument();
    expect(within(first).getByText("Submitted late")).toHaveClass("badge", "badge-warning");
    expect(within(first).getByText("Feedback: 0")).toBeInTheDocument();
    expect(within(first).getByRole("link", { name: "Open milestone" })).toHaveAttribute(
      "href",
      "/supervisor/milestones/10"
    );

    // An older version is not marked Latest; Reviewed uses the F-09 badge colour.
    expect(within(items[1]).queryByText("Latest")).not.toBeInTheDocument();
    expect(within(items[1]).getByText("Reviewed")).toHaveClass("badge", "badge-success");
    expect(within(items[1]).getByText("Feedback: 2")).toBeInTheDocument();

    // Team options come from the supervisor's teams; Milestone is disabled until a team is chosen.
    const team = screen.getByLabelText("Team") as HTMLSelectElement;
    expect(Array.from(team.options).map((o) => o.textContent)).toEqual(["All", "Team Alpha", "Team Beta"]);
    expect(screen.getByLabelText("Milestone")).toBeDisabled();
    const status = screen.getByLabelText("Status") as HTMLSelectElement;
    expect(Array.from(status.options).map((o) => o.textContent)).toEqual([
      "All",
      "Submitted",
      "Submitted late",
      "Reviewed",
    ]);
  });

  it("TEST-12-07: filters come from the URL, go into the URL and the request, and Team All clears them", async () => {
    const fetchMock = mockApi((url) => (isListUrl(url) ? listResponse(url) : undefined));
    startAt("/supervisor/submissions?teamId=1");
    render(<App />);

    expect(await cards()).toHaveLength(2);
    const team = screen.getByLabelText("Team") as HTMLSelectElement;
    expect(team.value).toBe("1");
    const milestone = screen.getByLabelText("Milestone") as HTMLSelectElement;
    await waitFor(() => expect(milestone).toBeEnabled());
    expect(Array.from(milestone.options).map((o) => o.textContent)).toEqual(["All", "SRS draft", "Design review"]);
    expect(queryOf(listCalls(fetchMock).at(-1)!).toString()).toBe("teamId=1");

    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "Reviewed" } });
    await waitFor(() => expect(window.location.search).toBe("?teamId=1&status=Reviewed"));
    await waitFor(() => expect(queryOf(listCalls(fetchMock).at(-1)!).toString()).toBe("teamId=1&status=Reviewed"));
    await waitFor(async () => expect(await cards()).toHaveLength(1));
    expect(within((await cards())[0]).getByText("SRS draft v1")).toBeInTheDocument();

    fireEvent.change(milestone, { target: { value: "10" } });
    await waitFor(() => expect(window.location.search).toBe("?teamId=1&milestoneId=10&status=Reviewed"));
    await waitFor(() =>
      expect(queryOf(listCalls(fetchMock).at(-1)!).toString()).toBe("teamId=1&milestoneId=10&status=Reviewed")
    );

    // Choosing another team resets the milestone; choosing All removes teamId and milestoneId.
    fireEvent.change(team, { target: { value: "2" } });
    await waitFor(() => expect(window.location.search).toBe("?teamId=2&status=Reviewed"));
    fireEvent.change(team, { target: { value: "" } });
    await waitFor(() => expect(window.location.search).toBe("?status=Reviewed"));
    await waitFor(() => expect(queryOf(listCalls(fetchMock).at(-1)!).toString()).toBe("status=Reviewed"));
    expect(screen.getByLabelText("Milestone")).toBeDisabled();
  });

  it("TEST-12-07: a rejected filter shows the server message, 404 a fixed text, and [] the empty state", async () => {
    mockApi((url) =>
      isListUrl(url)
        ? {
            status: 400,
            body: {
              error: { code: "INVALID_FILTER", message: "status must be one of: Submitted, Submitted late, Reviewed" },
            },
          }
        : undefined
    );
    startAt("/supervisor/submissions?status=Overdue");
    const first = render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "status must be one of: Submitted, Submitted late, Reviewed"
    );
    expect(screen.queryByRole("list", { name: "Submissions" })).not.toBeInTheDocument();
    first.unmount();

    mockApi((url) =>
      isListUrl(url) ? { status: 404, body: { error: { code: "NOT_FOUND", message: "Resource not found" } } } : undefined
    );
    startAt("/supervisor/submissions?teamId=99");
    const second = render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("The selected team or milestone is not one of your teams.");
    second.unmount();

    mockApi((url) => (isListUrl(url) ? { status: 200, body: { submissions: [] } } : undefined));
    startAt("/supervisor/submissions?teamId=2");
    render(<App />);
    expect(await screen.findByText("No submissions match these filters.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("TEST-12-07: no teams shows its own text, and 401 ends the session", async () => {
    mockApi((url) => {
      if (url.endsWith("/api/teams")) return { status: 200, body: { teams: [] } };
      if (isListUrl(url)) return { status: 200, body: { submissions: [] } };
      return undefined;
    });
    startAt("/supervisor/submissions");
    const first = render(<App />);
    // Positive control: the submissions page itself (the dashboard has the same no-teams text).
    expect(await screen.findByRole("heading", { name: "Submissions" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/supervisor/submissions");
    expect(await screen.findByText("You are not assigned to any team yet.")).toBeInTheDocument();
    first.unmount();

    sessionStorage.clear();
    mockApi((url) =>
      isListUrl(url)
        ? { status: 401, body: { error: { code: "UNAUTHENTICATED", message: "Authentication required" } } }
        : undefined
    );
    startAt("/supervisor/submissions");
    render(<App />);
    expect(await screen.findByRole("button", { name: "Log in" })).toBeInTheDocument();
    expect(sessionStorage.getItem("cpms_token")).toBeNull();
  });

  it("TEST-12-07: a slower response for an older filter does not replace the newer list", async () => {
    let releaseFirst: (r: MockResponse) => void = () => {};
    let firstListCall = true;
    mockApi((url) => {
      if (!isListUrl(url)) return undefined;
      if (firstListCall) {
        firstListCall = false;
        return new Promise<MockResponse>((resolve) => {
          releaseFirst = resolve;
        });
      }
      return listResponse(url);
    });
    startAt("/supervisor/submissions");
    render(<App />);

    fireEvent.change(await screen.findByLabelText("Status"), { target: { value: "Submitted" } });
    await waitFor(async () => expect(await cards()).toHaveLength(1));
    // The unfiltered response arrives last; the list must still show the Submitted filter only.
    releaseFirst(listResponse("/api/submissions"));
    await new Promise((r) => setTimeout(r, 20));
    const items = await cards();
    expect(items).toHaveLength(1);
    expect(within(items[0]).getByText("Beta plan")).toBeInTheDocument();
  });

  it("TEST-12-11: empty values and a milestoneId without teamId are never sent and leave the URL (PR #87 note 1)", async () => {
    const fetchMock = mockApi((url) => (isListUrl(url) ? listResponse(url) : undefined));
    startAt("/supervisor/submissions?teamId=&status=Reviewed");
    const first = render(<App />);
    expect(await cards()).toHaveLength(1);
    expect(listCalls(fetchMock).map((u) => queryOf(u).toString())).toEqual(["status=Reviewed"]);
    expect(window.location.search).toBe("?status=Reviewed");
    first.unmount();

    const second = mockApi((url) => (isListUrl(url) ? listResponse(url) : undefined));
    startAt("/supervisor/submissions?milestoneId=10&status=Submitted");
    render(<App />);
    expect(await cards()).toHaveLength(1);
    expect(listCalls(second).map((u) => queryOf(u).toString())).toEqual(["status=Submitted"]);
    expect(window.location.search).toBe("?status=Submitted");
    expect(listCalls(second).every((u) => !u.includes("milestoneId") && !u.includes("teamId="))).toBe(true);
  });
});
