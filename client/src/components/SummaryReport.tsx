import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { ApiError, REPORT_STATUSES, ReportCounts, SummaryReport as Report, getSummaryReportApi } from "../api.js";

// F-11 (FR-22): supervisor summary report. Table at >= 1024 px, one card per team below (theme.css).

// "77.5 (2 released)" or "— (0 released)".
function averageText(counts: ReportCounts): string {
  const average = counts.averageReleasedGrade === null ? "—" : counts.averageReleasedGrade.toFixed(1);
  return `${average} (${counts.releasedGradeCount} released)`;
}

function values(counts: ReportCounts): Array<[string, string]> {
  return [
    ["Milestones", String(counts.milestoneCount)],
    ...REPORT_STATUSES.map((s): [string, string] => [s, String(counts.statusCounts[s])]),
    ["Late submissions", String(counts.lateSubmissions)],
    ["Average released grade", averageText(counts)],
  ];
}

const ReportCard: React.FC<{ label: string; counts: ReportCounts }> = ({ label, counts }) => (
  <section className="card report-card" aria-label={label}>
    <h4>{label}</h4>
    <dl>
      {values(counts).map(([name, value]) => (
        <React.Fragment key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </React.Fragment>
      ))}
    </dl>
  </section>
);

export const SummaryReport: React.FC = () => {
  const { token, logout } = useAuth();
  const [report, setReport] = useState<Report | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;

    getSummaryReportApi(token)
      .then((data) => active && setReport(data))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return logout();
        if (active) setError(err instanceof Error ? err.message : "Could not load the report");
      })
      .finally(() => active && setIsLoading(false));

    return () => {
      active = false;
    };
  }, [token]); // logout is recreated each render; it is only called on 401

  const columns = ["Milestones", ...REPORT_STATUSES, "Late submissions", "Average released grade"];

  return (
    <div>
      <h2 className="page-title">Summary report</h2>
      <p className="page-subtitle">Milestone status, late submissions and released grades of your teams.</p>
      <div className="page-links">
        <Link className="btn btn-secondary" to="/supervisor">
          Back to dashboard
        </Link>
      </div>

      {isLoading && <p className="loading">Loading…</p>}
      {error && <p role="alert" className="alert">{error}</p>}
      {report && report.teams.length === 0 && (
        <p className="empty-state">You are not assigned to any team yet.</p>
      )}

      {report && report.teams.length > 0 && (
        <>
          <div className="card report-table-wrap">
            <table className="report-table">
              <caption>Summary report of your teams</caption>
              <thead>
                <tr>
                  <th scope="col">Team</th>
                  {columns.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.teams.map((row) => (
                  <tr key={row.teamId}>
                    <th scope="row">{row.teamName}</th>
                    {values(row).map(([name, value]) => (
                      <td key={name}>{value}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Totals</th>
                  {values(report.totals).map(([name, value]) => (
                    <td key={name}>{value}</td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="report-cards">
            {report.teams.map((row) => (
              <ReportCard key={row.teamId} label={row.teamName} counts={row} />
            ))}
            <ReportCard label="Totals" counts={report.totals} />
          </div>
        </>
      )}
    </div>
  );
};
