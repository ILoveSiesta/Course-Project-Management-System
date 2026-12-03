import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import {
  ApiError,
  Milestone,
  SubmissionVersionRow,
  Team,
  VERSION_STATUSES,
  getSubmissionVersionsApi,
  getTeamMilestonesApi,
  getTeamsApi,
} from "../api.js";
import { formatDeadline } from "../format.js";
import { STATUS_BADGE_CLASS } from "./TeamDetails.js";

// F-12 (FR-23): every submission version of the supervisor's teams, filtered by team, milestone and status.
// The filters live in the URL query string (contract v0.3 §3).

const NOT_IN_SCOPE_MESSAGE = "The selected team or milestone is not one of your teams.";

interface Filters {
  teamId: string;
  milestoneId: string;
  status: string;
}

// Only non-empty values are kept, in a fixed order, and a milestoneId needs a teamId (contract v0.3 §3).
function toQuery(f: Filters): string {
  const q = new URLSearchParams();
  if (f.teamId) q.set("teamId", f.teamId);
  if (f.teamId && f.milestoneId) q.set("milestoneId", f.milestoneId);
  if (f.status) q.set("status", f.status);
  return q.toString();
}

const VersionCard: React.FC<{ row: SubmissionVersionRow }> = ({ row }) => (
  <li className="card submission-row">
    <div className="submission-row-header">
      <span className="submission-row-team">{row.team.name}</span>
      <span className={STATUS_BADGE_CLASS[row.status]}>{row.status}</span>
    </div>
    <h3>{row.milestone.title}</h3>
    <p className="submission-row-version">
      <span>Version {row.version}</span>
      {row.isLatest && <span className="badge badge-neutral">Latest</span>}
      {row.daysLate > 0 && <span className="badge badge-warning">Late (+{row.daysLate} d)</span>}
    </p>
    <p className="submission-row-title">{row.title}</p>
    <p className="muted">
      Submitted by: {row.submittedBy.name} at {formatDeadline(row.submittedAt)}
    </p>
    <p className="muted">Feedback: {row.feedbackCount}</p>
    <Link to={`/supervisor/milestones/${row.milestone.id}`}>Open milestone</Link>
  </li>
);

export const SupervisorSubmissions: React.FC = () => {
  const { token, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const filters: Filters = {
    teamId: searchParams.get("teamId") ?? "",
    milestoneId: searchParams.get("milestoneId") ?? "",
    status: searchParams.get("status") ?? "",
  };
  const query = toQuery(filters);

  const [teams, setTeams] = useState<Team[] | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [rows, setRows] = useState<SubmissionVersionRow[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [teamsError, setTeamsError] = useState<string | null>(null);

  // Empty values and a milestoneId without a teamId leave the URL (they are never sent either).
  const rawSearch = searchParams.toString();
  useEffect(() => {
    if (rawSearch !== query) setSearchParams(new URLSearchParams(query), { replace: true });
  }, [rawSearch, query]); // setSearchParams is not stable across renders in every router version

  useEffect(() => {
    if (!token) return;
    let active = true;
    getTeamsApi(token)
      .then((list) => active && setTeams(list))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return logout();
        if (active) setTeamsError(err instanceof Error ? err.message : "Could not load your teams");
      });
    return () => {
      active = false;
    };
  }, [token]); // logout is recreated each render; it is only called on 401

  // Milestone options of the selected team (only a team the supervisor has).
  const selectedTeam = useMemo(
    () => teams?.find((t) => String(t.id) === filters.teamId) ?? null,
    [teams, filters.teamId]
  );
  useEffect(() => {
    setMilestones([]);
    if (!token || !selectedTeam) return;
    let active = true;
    getTeamMilestonesApi(token, selectedTeam.id)
      .then((list) => active && setMilestones(list))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return logout();
      });
    return () => {
      active = false;
    };
  }, [token, selectedTeam]);

  // The list for the current filters; a response for older filters is ignored (`active`).
  useEffect(() => {
    if (!token) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    getSubmissionVersionsApi(token, query)
      .then((list) => active && setRows(list))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return logout();
        if (!active) return;
        setRows(null);
        if (err instanceof ApiError && err.status === 404) setError(NOT_IN_SCOPE_MESSAGE);
        else setError(err instanceof Error ? err.message : "Could not load submissions");
      })
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [token, query]);

  const update = (next: Filters) => setSearchParams(new URLSearchParams(toQuery(next)));

  return (
    <div>
      <h2 className="page-title">Submissions</h2>
      <p className="page-subtitle">Every submitted version of your teams, newest first.</p>
      <div className="page-links">
        <Link className="btn btn-secondary" to="/supervisor">
          Back to dashboard
        </Link>
      </div>

      {teamsError && <p role="alert" className="alert">{teamsError}</p>}

      {teams && teams.length === 0 ? (
        <p className="empty-state">You are not assigned to any team yet.</p>
      ) : (
        <>
          <form className="card filter-form" aria-label="Filters" onSubmit={(e) => e.preventDefault()}>
            <div className="form-field">
              <label htmlFor="filter-team">Team</label>
              <select
                id="filter-team"
                value={filters.teamId}
                onChange={(e) => update({ teamId: e.target.value, milestoneId: "", status: filters.status })}
              >
                <option value="">All</option>
                {(teams ?? []).map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="filter-milestone">Milestone</label>
              <select
                id="filter-milestone"
                value={filters.teamId ? filters.milestoneId : ""}
                disabled={!filters.teamId}
                onChange={(e) => update({ ...filters, milestoneId: e.target.value })}
              >
                <option value="">All</option>
                {milestones.map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="filter-status">Status</label>
              <select
                id="filter-status"
                value={filters.status}
                onChange={(e) => update({ ...filters, status: e.target.value })}
              >
                <option value="">All</option>
                {VERSION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </form>

          {isLoading && <p className="loading">Loading…</p>}
          {error && <p role="alert" className="alert">{error}</p>}
          {!isLoading && !error && rows && rows.length === 0 && (
            <p className="empty-state">No submissions match these filters.</p>
          )}
          {!error && rows && rows.length > 0 && (
            <ul className="plain-list" aria-label="Submissions">
              {rows.map((row) => (
                <VersionCard key={row.id} row={row} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
};
