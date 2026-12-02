import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { ApiError, BoardMilestone, BoardTeam, MilestoneStatus, getBoardApi } from "../api.js";
import { formatDeadline } from "../format.js";
import { STATUS_BADGE_CLASS } from "./TeamDetails.js";

const BR12_STATUS_ORDER: MilestoneStatus[] = [
  "Not submitted",
  "Overdue",
  "Submitted",
  "Submitted late",
  "Reviewed",
];

export const StudentBoard: React.FC = () => {
  const { token, logout } = useAuth();
  const [team, setTeam] = useState<BoardTeam | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;

    getBoardApi(token)
      .then((data) => {
        if (!active) return;
        setTeam(data.teams[0] ?? null);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return logout();
        if (active) setError(err instanceof Error ? err.message : "Could not load the progress board");
      })
      .finally(() => active && setIsLoading(false));

    return () => {
      active = false;
    };
  }, [token]); // logout is recreated each render; it is only called on 401

  const grouped = new Map<MilestoneStatus, BoardMilestone[]>(BR12_STATUS_ORDER.map((s) => [s, []]));
  if (team) {
    for (const m of team.milestones) {
      grouped.get(m.status)?.push(m);
    }
  }

  return (
    <div>
      <p className="page-actions">
        <Link className="btn btn-secondary" to="/student">
          ← Back to dashboard
        </Link>
      </p>
      <h2 className="page-title">Progress board</h2>
      {team && <p className="page-subtitle">{team.name}</p>}
      {isLoading && <p className="loading">Loading…</p>}
      {error && <p role="alert" className="alert">{error}</p>}
      {!isLoading && !error && !team && (
        <p className="empty-state">You are not assigned to a team yet.</p>
      )}
      {!isLoading && !error && team && (
        <div className="board-grid">
          {BR12_STATUS_ORDER.map((status) => {
            const items = grouped.get(status) ?? [];
            return (
              <section key={status} className="card board-group">
                <h3 className="board-group-heading">
                  <span>{status}</span>
                  <span className="board-group-count">({items.length})</span>
                </h3>
                {items.length === 0 ? (
                  <p className="empty-state">None</p>
                ) : (
                  <ul className="plain-list milestone-list">
                    {items.map((m) => (
                      <li key={m.id}>
                        <div className="milestone-header">
                          <div className="milestone-title">
                            <Link to={`/student/milestones/${m.id}`}>{m.title}</Link>
                          </div>
                          <span className={STATUS_BADGE_CLASS[m.status]}>{m.status}</span>
                        </div>
                        <div className="milestone-meta">
                          Due: <span>{formatDeadline(m.deadline)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
