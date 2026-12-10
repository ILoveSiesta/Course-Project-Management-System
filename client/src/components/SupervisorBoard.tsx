import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { ApiError, BoardColumn, BoardTeam, getBoardApi } from "../api.js";
import { STATUS_BADGE_CLASS } from "./TeamDetails.js";

export const SupervisorBoard: React.FC = () => {
  const { token, logout } = useAuth();
  const [columns, setColumns] = useState<BoardColumn[]>([]);
  const [teams, setTeams] = useState<BoardTeam[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;

    getBoardApi(token)
      .then((data) => {
        if (!active) return;
        setColumns(data.columns);
        setTeams(data.teams);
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

  return (
    <div>
      <p className="page-actions">
        <Link className="btn btn-secondary" to="/supervisor">
          ← Back to dashboard
        </Link>
      </p>
      <h2 className="page-title">Progress board</h2>
      {isLoading && <p className="loading">Loading…</p>}
      {error && <p role="alert" className="alert">{error}</p>}
      {!isLoading && !error && teams.length === 0 && (
        <p className="empty-state">You are not assigned to any team yet.</p>
      )}
      {!isLoading && !error && teams.length > 0 && (
        <>
          <div className="board-desktop">
            {/* #133: the card keeps its padding; the scrolling area inside has none, so nothing is drawn left of the sticky Team column. */}
            <div className="card">
              <div className="board-table-wrap">
              <table className="board-table">
                <thead>
                  <tr>
                    <th scope="col">Team</th>
                    {columns.length === 0 ? (
                      <th scope="col">Milestones</th>
                    ) : (
                      columns.map((col) => (
                        <th key={col.key} scope="col" title={col.title}>
                          <span className="board-col-title">{col.title}</span>
                        </th>
                      ))
                    )}
                  </tr>
                </thead>
                <tbody>
                  {teams.map((team) => (
                    <tr key={team.id}>
                      <th scope="row">
                        {team.name}
                        {team.milestones.length === 0 && <span className="board-empty-note">No milestones yet</span>}
                      </th>
                      {team.milestones.length === 0 ? (
                        // #133: the note stays in the sticky row header; every milestone column shows "—" like other empty cells.
                        Array.from({ length: Math.max(columns.length, 1) }, (_, i) => (
                          <td key={columns[i]?.key ?? "none"} className="muted">
                            —
                          </td>
                        ))
                      ) : (
                        columns.map((col) => {
                          const cellItems = team.milestones.filter((m) => m.columnKey === col.key);
                          if (cellItems.length === 0) {
                            return (
                              <td key={col.key} className="muted">
                                —
                              </td>
                            );
                          }
                          return (
                            <td key={col.key}>
                              <div className="board-cell-badges">
                                {cellItems.map((m) => (
                                  <Link
                                    key={m.id}
                                    to={`/supervisor/milestones/${m.id}`}
                                    className="board-cell-link"
                                  >
                                    <span className={STATUS_BADGE_CLASS[m.status]}>{m.status}</span>
                                  </Link>
                                ))}
                              </div>
                            </td>
                          );
                        })
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </div>

          <div className="board-mobile">
            {teams.map((team) => (
              <section key={team.id} className="card board-team-card">
                <h3>{team.name}</h3>
                {team.milestones.length === 0 ? (
                  <p className="empty-state">No milestones yet</p>
                ) : (
                  <ul className="plain-list board-mobile-list">
                    {team.milestones.map((m) => (
                      <li key={m.id}>
                        <Link to={`/supervisor/milestones/${m.id}`} className="board-mobile-link">
                          <span className="board-mobile-title">{m.title}</span>
                          <span> — </span>
                          <span className={STATUS_BADGE_CLASS[m.status]}>{m.status}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
