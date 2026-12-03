# F-12 Submission Filtering — Engineering Contract

> Commit this contract as the **first** commit of the feature branch (`docs(F-12): contract`), then the failing
> tests (`test(F-12): ...`), then the implementation (`feat(F-12): ...`). Revise it with a new version row
> rather than rewriting history. After merge, add the AC and test IDs to `docs/traceability.md`.
>
> **Status (v0.4):** implemented and tested on the feature branch `feature/F-12-submission-filter` (#114):
> contract v0.3 `d448bc8` → RED `c9c5b21` → GREEN `3a33af1`; results in §8. Not yet released (final release `v1.0.0`).

| Version | Date | Author(s) | Change |
|---|---|---|---|
| 0.1 | 2026-11-22 | ILoveSiesta | Initial contract for F-12 (#84) |
| 0.2 | 2026-11-22 | ILoveSiesta | §2.2, AC-12-05, TEST-12-05: `teamId` / `milestoneId` above the INT4 maximum `2147483647` → `404 NOT_FOUND`, not `500` (same class of defect as #89); `400` format errors still come first |
| 0.3 | 2026-12-03 | ILoveSiesta | #114, before the RED commit. Settles the two open notes from the PR #87 review: (1) an **empty value** (`?teamId=&status=`), a value given twice or a bracket form (`teamId[]=1`) → `400 INVALID_FILTER`, and the UI never sends an empty filter (decided by ILoveSiesta 2026-12-02; §2.2, §3, AC-12-09, TEST-12-09, TEST-12-11); (2) `isLatest` is computed from `max(version)` over **all** versions of each milestone, not only the rows that pass the `status` filter (§2.4, AC-12-10, TEST-12-10). Also: exact integer format `^[1-9][0-9]*$` (§2.2); the first invalid parameter in the order `teamId`, `milestoneId`, `status` is reported; the UI drops a `milestoneId` without a `teamId` and shows a fixed text for `404` (§3); tests use their own supervisors and teams so the unfiltered list is fully known (§7); TEST-12-08 moves to its own E2E file; `/api/submissions` joins the NFR-10 run (TEST-11-09) |
| 0.4 | 2026-12-03 | ILoveSiesta | #114 after GREEN: status header, §2.4 query count as measured, §8 results (RED/GREEN counts, regression, NFR-10, probes). No AC or test changes |
| 0.5 | 2026-12-03 | ILoveSiesta | #117: STS references the cross-sprint E2E journey `TEST-E2E-03`; no AC or test of this contract changed |

## 1. Linked requirements

- **FR:** FR-23 (a supervisor can filter the submission list by team, milestone and status)
- **BR:** BR-02 (assigned teams only), BR-03 (supervisor-only operation), BR-12 (status vocabulary), BR-09 (feedback bound to one version), BR-06 (versions kept)
- **NFR:** NFR-02, NFR-03 (filters cannot widen access), NFR-05 (error shape), NFR-10 (unfiltered list inside the Sprint 3 response-time check, see F-11 §2.4), NFR-11, NFR-12 (the UI explains a rejected filter)
- **Decisions:** D-04

## 2. Feature-level design

### 2.1 Behaviour and workflow

- Today a supervisor sees submissions only per milestone (`GET /api/milestones/:id/submissions`). F-12 adds one cross-team list of **submission versions** for all assigned teams, `GET /api/submissions`, with three optional filters combined with AND: `teamId`, `milestoneId`, `status`.
- Rows are sorted by `submittedAt` descending (newest first), then `id` descending. Every version is a row; `isLatest` marks the latest version of its milestone.
- **Version status** (the BR-12 vocabulary applied to one version, first match wins): `Reviewed` (the version has ≥ 1 feedback) → `Submitted late` (`daysLate > 0`) → `Submitted`. `Overdue` and `Not submitted` describe milestones without a submission, so they are not valid values for this list.
- The screen `/supervisor/submissions` has three selects (Team, Milestone, Status) whose values are kept in the URL query string, so a reload or a shared link keeps the filters.
- No pagination in Sprint 3: the NFR-10 dataset (600 versions) is measured unfiltered; if lists grow beyond that, pagination is recorded as technical debt.

### 2.2 Validation and check order

Check order (same precedent as F-06: request format before scope): `401` → `403` → `400` format → `404` scope.

| Parameter | Valid values | Invalid → |
|---|---|---|
| `teamId` | one string of decimal digits matching `^[1-9][0-9]*$` | `400 INVALID_FILTER` ("teamId must be a positive integer") |
| `milestoneId` | same as `teamId` | `400 INVALID_FILTER` ("milestoneId must be a positive integer") |
| `status` | exactly `Submitted`, `Submitted late` or `Reviewed` (case-sensitive) | `400 INVALID_FILTER` ("status must be one of: Submitted, Submitted late, Reviewed") — includes `Overdue` and `Not submitted` |

- **Format (v0.3):** `0`, `-1`, `01`, `+1`, ` 1`, `1.0`, `1e3`, `0x10` and `abc` are invalid. A value that is not one string — given twice (`teamId=1&teamId=2`, also `teamId=1&teamId=1`) or in a bracket form (`teamId[]=1`, `teamId[a]=1`) — is invalid.
- **Empty value (v0.3, PR #87 note 1):** a parameter that is present but empty (`?teamId=`, `?status=`, or `?teamId` without `=`) is invalid (`400 INVALID_FILTER`), not "not given"; only an absent parameter means "no filter". The UI never sends an empty parameter (§3).
- **Which error is reported:** the parameters are checked in the order `teamId`, `milestoneId`, `status`; the response names the first invalid one. The body is `{ "error": { "code": "INVALID_FILTER", "message": "..." } }` with no `submissions` field.
- Unknown parameters are ignored.
- **Scope:** a `teamId` that does not exist or is not assigned to the caller → `404 NOT_FOUND`; a `milestoneId` that does not exist or belongs to an unassigned team → `404 NOT_FOUND` (no disclosure, as in F-02).
- **Upper bound:** a well-formed id above `2147483647` (PostgreSQL INT4 maximum) cannot be an existing id, so `teamId` or `milestoneId` above it → `404 NOT_FOUND` like an unknown id. It is decided at the scope step without sending the value to the database (never `500`, see #89); a format error in any parameter is still reported first (`400`).
- A valid in-scope `teamId` with an in-scope `milestoneId` of a different team → `200` with `submissions: []` (both filters are allowed; the combination matches nothing).
- Without `teamId`/`milestoneId`, the list is always limited to assigned teams: a filter can narrow the list but never widen it.

### 2.3 Permissions

| Caller | Result |
|---|---|
| No / invalid / logged-out token | `401 UNAUTHENTICATED` |
| Student | `403 FORBIDDEN` (`requireRole("SUPERVISOR")`), no data — also with invalid filters (403 before 400) |
| Supervisor | `200`, versions of assigned teams only |

### 2.4 Query design

- One `submission.findMany` with `where: { milestone: { team: scopeFilter(user), teamId?, id? }, ...statusWhere }`, `include` milestone (id, title, deadline, team id/name), submitter (id, name), `_count.feedback`, ordered by `submittedAt desc, id desc`.
- The status filter is applied in the `where`, so the database returns only matching rows: `Reviewed` = `feedback: { some: {} }`; `Submitted late` = `feedback: { none: {} }, daysLate: { gt: 0 }`; `Submitted` = `feedback: { none: {} }, daysLate: 0`.
- **`isLatest` (v0.3, PR #87 note 2):** one `submission.groupBy({ by: ["milestoneId"], where: { milestoneId: { in: <milestones in the result> } }, _max: { version: true } })`. Its `where` has **no status condition**, so the maximum is taken over all versions of each milestone: an older `Reviewed` version stays `isLatest: false` when a newer `Submitted late` version exists, even when the list is filtered by `status=Reviewed`. No per-row query.
- Scope checks for `teamId` / `milestoneId` are one `findFirst` each (only when the parameter is given). At most four Prisma calls; the number of SQL statements does not depend on the number of teams or rows (measured: the same count for 2 and 20 teams, §8).

### 2.5 Dependencies and layers that need no change

- Depends on F-03 (submissions), F-04 (feedback count), F-09 (status vocabulary).
- **Database:** no schema change, no migration (existing index `Submission(milestoneId, submittedAt)`).
- **Existing endpoints and pages:** unchanged; the per-milestone submission list stays as it is. `GET /api/submissions/:submissionId` keeps its behaviour (the new route is the collection path `/`).

## 3. UI specification

| Screen | Route | Content | States |
|---|---|---|---|
| Supervisor submissions | `/supervisor/submissions` (link "Submissions" on `/supervisor`, next to "Progress board" and "Summary report") | Filter form: Team (All + assigned teams from `GET /api/teams`), Milestone (All + milestones of the selected team from `GET /api/teams/:id/milestones`; disabled until a team is chosen), Status (All, Submitted, Submitted late, Reviewed). Result list: one card per version with team, milestone title, "Version N" (+ "Latest" badge), version title, submitter, submitted time (`formatDeadline`), late badge "Late (+N d)" (as in F-03), version status badge (F-09 colours), "Feedback: N", link "Open milestone" to `/supervisor/milestones/:id` | Loading; error (`.alert` with the server message, for example an invalid status in a hand-edited URL; `404` → "The selected team or milestone is not one of your teams."; 401 → logout); empty result (`.empty-state` "No submissions match these filters."); no teams ("You are not assigned to any team yet.") |

- Changing a select updates the URL query (`?teamId=1&status=Reviewed`) and reloads the list; changing the team resets the milestone filter; choosing "All" removes that parameter from the URL.
- **Empty and incomplete values (v0.3):** the request is built only from parameters with a non-empty value. An empty parameter in the URL (`?teamId=&status=Reviewed`) is removed from the URL and not sent; a `milestoneId` without a `teamId` is removed as well (the Milestone select needs a team). Non-empty values from a hand-edited URL are sent as they are, so the server decides and the UI shows its message.
- A newer filter change wins: a response that arrives after the filters changed again is ignored.
- Badges reuse the F-09 mapping (`STATUS_BADGE_CLASS`); new classes in `client/src/theme.css` only; no inline styles; long titles break inside the card. NFR-11: no horizontal page scrolling at 375 px and 1280 px.

## 4. API specification

| Method | Path | Auth / role | Request | Success response | Errors |
|---|---|---|---|---|---|
| GET | `/api/submissions` | Supervisor (assigned teams) | Query (all optional): `teamId`, `milestoneId`, `status` | `200 { submissions: SubmissionRow[] }` | `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `400 INVALID_FILTER`, `404 NOT_FOUND` |

```json
{
  "submissions": [
    {
      "id": 31,
      "version": 2,
      "isLatest": true,
      "title": "SRS draft v2",
      "link": "https://example.com/srs-v2",
      "submittedAt": "2026-12-03T02:10:00.000Z",
      "daysLate": 1,
      "submittedBy": { "id": 3, "name": "Student One" },
      "feedbackCount": 0,
      "status": "Submitted late",
      "team": { "id": 1, "name": "Team Alpha" },
      "milestone": { "id": 10, "title": "SRS draft", "deadline": "2026-12-02T16:59:00.000Z" }
    }
  ]
}
```

`GET /api/submissions/:submissionId` (F-03) is unchanged; the new list is on the collection path of the same router. Errors use `{ "error": { "code", "message" } }`.

## 5. Data specification

No schema change and no migration. Reads `Submission`, `Milestone`, `Team`, `SupervisorAssignment`, submitter `User` (id, name) and `Feedback` count.

## 6. Acceptance criteria

| AC ID | Given / When / Then |
|---|---|
| AC-12-01 | **Given** a supervisor with versions in two assigned teams and a third team they are not assigned to, **when** they request the list without filters, **then** every version of the two teams is returned, newest first, with team, milestone, version, `isLatest`, submitter, `daysLate`, `feedbackCount` and version status, and no version of the unassigned team. |
| AC-12-02 | **Given** that data, **when** `teamId`, `milestoneId` and `status` are used alone and together, **then** only versions matching every given filter are returned (AND), and an in-scope team with a milestone of another team returns `200` with an empty list. |
| AC-12-03 | **Given** a version with feedback, a late version without feedback and an on-time version without feedback, **when** listed, **then** their `status` is `Reviewed`, `Submitted late` and `Submitted`; an earlier version keeps its own status after a newer version is submitted (BR-09). |
| AC-12-04 | **Given** `teamId=abc`, `milestoneId=0`, `status=Overdue` or `status=reviewed`, **when** requested, **then** `400 INVALID_FILTER` with a message naming the parameter and no `submissions` field. |
| AC-12-05 | **Given** a supervisor not assigned to a team, **when** they request `teamId=<that team>` or `milestoneId=<its milestone>`, **then** `404 NOT_FOUND` with no data; without filters, no version of that team appears; the same requests by an assigned supervisor succeed (positive control). **Given** any supervisor, **when** `teamId` or `milestoneId` is above `2147483647`, **then** `404 NOT_FOUND` with no data (never `500`), unless another parameter is malformed (`400 INVALID_FILTER` first). |
| AC-12-06 | **Given** a student, **when** they call the list (with or without filters, also an invalid one), **then** `403 FORBIDDEN` with no data; **given** no token or an invalid token, **then** `401 UNAUTHENTICATED`. |
| AC-12-07 | **Given** the submissions screen, **when** the supervisor chooses filters, **then** the URL query string holds them, the list reloads with only matching versions, a reload keeps the filters, an empty result shows "No submissions match these filters.", and a rejected filter shows the server's message (NFR-12). |
| AC-12-08 | **Given** viewport widths of 375 px and 1280 px, **when** the screen is shown, **then** filters and results have no horizontal page scrolling (NFR-11). |
| AC-12-09 | **Given** a parameter that is present but empty (`?teamId=`, `?status=`), given twice or in a bracket form, **when** requested, **then** `400 INVALID_FILTER` naming the parameter; **given** the UI with an empty or incomplete value in its URL, **when** the list loads, **then** the request carries no empty parameter and no `milestoneId` without `teamId`. |
| AC-12-10 | **Given** a milestone whose v1 has feedback (`Reviewed`) and whose v2 is late without feedback, **when** the list is filtered by `status=Reviewed`, **then** v1 is returned with `isLatest: false` (the latest version of the milestone is v2, which the filter hides). |

## 7. Software Test Specification (STS)

Test data (API tests): the file creates its own teams (`F12 …`) and users (`f12-…`) and removes them afterwards, because the seed teams can hold versions left by other test files. Supervisor **A** is assigned to `F12 Alpha` and `F12 Beta`; supervisor **B** only to `F12 Gamma`; a student member of each team submits; seed `student1` is the student for `403`.

| Test ID | AC | Level | Precondition / input | Action | Expected result | File › test |
|---|---|---|---|---|---|---|
| TEST-12-01 | AC-12-01 | API + DB | Alpha: milestone A v1, v2; Beta: milestone B v1; Gamma (not assigned to supervisor A): milestone C v1 | `GET /api/submissions` as supervisor A | exactly the Alpha and Beta rows, ordered by `submittedAt` desc then `id` desc; A v2 `isLatest` true, A v1 false; no Gamma row; every field of §4 present | `server/tests/api/submission-filter.api.test.ts` › TEST-12-01 |
| TEST-12-02 | AC-12-02 | API + DB | Data of TEST-12-01 (feedback on A v1) | `?teamId=Alpha`, `?milestoneId=B`, `?status=Reviewed`, `?teamId=Alpha&status=Submitted late`, `?teamId=Alpha&milestoneId=A&status=Reviewed`, `?teamId=Alpha&milestoneId=B` | Only matching rows each time; last request `200` with `[]` | same file › TEST-12-02 |
| TEST-12-03 | AC-12-03 | API + DB | Alpha milestone A: v1 + feedback, v2 late; Alpha milestone D: v1 on time | List as supervisor A | A v1 `Reviewed`, A v2 `Submitted late`, D v1 `Submitted`; A v1 stays `Reviewed` with A v2 present | same file › TEST-12-03 |
| TEST-12-04 | AC-12-04 | API + DB | supervisor A | `?teamId=abc`, `?teamId=0`, `?teamId=-1`, `?teamId=01`, `?teamId=1.0`, `?teamId=1e3`, `?milestoneId=0`, `?status=Overdue`, `?status=Not%20submitted`, `?status=reviewed`, `?teamId=abc&status=Overdue` | `400 INVALID_FILTER` each time; message names the parameter (`teamId` for the last one); body has no `submissions` | same file › TEST-12-04 |
| TEST-12-05 | AC-12-05 | API + DB | Positive control: supervisor A `?teamId=Alpha` and `?milestoneId=A` `200`; supervisor B | supervisor B: `?teamId=Alpha`, `?milestoneId=A`, `?teamId=<id that does not exist>`, no filter; supervisor A: each of `teamId` and `milestoneId` = `2147483647`, `2147483648`, `99999999999999999999`, then `?teamId=2147483648&status=Overdue` | supervisor B: `404 NOT_FOUND` for the first three without data, no filter → only Gamma rows; supervisor A: `404 NOT_FOUND` for all six id requests (no `500`), the combined request `400 INVALID_FILTER` | same file › TEST-12-05 |
| TEST-12-06 | AC-12-06 | API + DB | Positive control supervisor A `200`; student1; no token; invalid token | `GET /api/submissions`, `?teamId=Alpha`, `?status=Overdue` | student1 `403 FORBIDDEN` without data (all three); no token and invalid token `401 UNAUTHENTICATED` | same file › TEST-12-06 |
| TEST-12-07 | AC-12-07 | UI | Mocked API: teams, milestones, list responses for each filter, an empty result, a `400 INVALID_FILTER` and a `404` | Render `/supervisor/submissions?teamId=1`; change Status to Reviewed; change Team to All; render `?status=Overdue`; render `?teamId=99` (404); render with `[]` | Team select preset from URL and Milestone select enabled; URL becomes `?teamId=1&status=Reviewed` and the request carries both; Team All removes `teamId` and `milestoneId`; alert shows the 400 message; alert shows the 404 text; empty-state text for `[]`; a card shows team, milestone, "Version 2", "Latest", status badge, late badge, "Feedback: 0" and the milestone link | `client/tests/SubmissionFilter.test.tsx` › TEST-12-07 |
| TEST-12-08 | AC-12-08 | E2E | Seeded data + one milestone and one version created through the API by the test | Log in as supervisor1, open `/supervisor/submissions` from the dashboard, apply the Team Alpha filter | URL has `teamId`; the created version is visible; no horizontal page scrolling at 375 × 812 and 1280 × 800 | `e2e/f12-submission-filter.spec.ts` › TEST-12-08 |
| TEST-12-09 | AC-12-09 | API + DB | supervisor A | `?teamId=`, `?milestoneId=`, `?status=`, `?teamId` (no `=`), `?teamId=1&teamId=1`, `?teamId[]=<Alpha>`, `?status[a]=Reviewed` | `400 INVALID_FILTER` each time naming the parameter, no `submissions` | `server/tests/api/submission-filter.api.test.ts` › TEST-12-09 |
| TEST-12-10 | AC-12-10 | API + DB | Data of TEST-12-01 (A v1 has feedback, A v2 late without feedback) | `?status=Reviewed` and `?milestoneId=A&status=Reviewed` as supervisor A | A v1 returned with `isLatest: false`; A v2 not returned | same file › TEST-12-10 |
| TEST-12-11 | AC-12-09 | UI | Mocked API | Render `/supervisor/submissions?teamId=&status=Reviewed`, then `?milestoneId=5&status=Submitted` | List request has `status` only (no `teamId=`, no `milestoneId`); the URL no longer holds the empty / orphan parameter | `client/tests/SubmissionFilter.test.tsx` › TEST-12-11 |
| TEST-11-09 | NFR-10 | Perf | F-11 dataset (20 × 10 × 3) | `GET /api/submissions` unfiltered among the measured endpoints | p95 ≤ 500 ms | `server/tests/perf/nfr10.perf.test.ts` › TEST-11-09 |

**System-level E2E (#117):** [`TEST-E2E-03`](E2E-cross-sprint-journey.md) (`e2e/sprint2-3-journey.spec.ts`) also covers this feature in a browser journey across Sprint 1–3 — step 10: team + milestone filter shows the two versions (Latest, statuses, feedback count); the Reviewed filter leaves one; the filters survive a reload.

## 8. Definition of Done and evidence

- [x] All AC-12-01..AC-12-10 implemented (`3a33af1`)
- [x] All STS tests executed and passing on a fresh test database (results below)
- [x] TDD red → green evidence recorded (contract `d448bc8` → RED `c9c5b21` with tests only → GREEN `3a33af1`)
- [x] Existing Sprint 1–3 tests (per-milestone submission list, feedback, revision history, board, report) still pass (none weakened or skipped)
- [x] `docs/system-sds.md` (0.29), `docs/traceability.md` (2.33), `docs/features.md` (2.2), `docs/ai-use.md` and `docs/sprints/sprint-3/README.md` (0.4) updated
- [ ] PR reviewed by the teammate (approve before merge) and merged into `sprint-3`

**RED `c9c5b21`** (tests only; application code as on `sprint-3` `2924f29`):

- `npx vitest run tests/api/submission-filter.api.test.ts` (server): **8 failed of 8** — every test fails on its first positive control or expected status with `expected 404 to be 200/400` (`GET /api/submissions` did not exist; the 401 cases alone would have passed, so each test starts with a supervisor request that must succeed).
- `npx vitest run tests/SubmissionFilter.test.tsx` (client): **6 failed of 6** — no "Submissions" link, heading, list, filters or alert (the no-teams test checks the page heading first, because the dashboard shows the same no-teams text).
- E2E `e2e/f12-submission-filter.spec.ts` on a throwaway database: **1 failed** — the API setup (milestone + version) passed, then the "Submissions" link was not found.
- `npm run test:perf --prefix server`: **1 failed** — `GET /api/submissions: expected 404 to be 200`.

**GREEN `3a33af1`** (all runs on this commit; throwaway databases for E2E, ports 3197/5197):

| Command | Result |
|---|---|
| `npm run build` | OK |
| `npm test` (server) | **230 passed** (34 files), 0 failed, 0 skipped — including `submission-filter.api.test.ts` 8/8 |
| `npm test` (client) | **77 passed** (20 files), 0 failed, 0 skipped — including `SubmissionFilter.test.tsx` 6/6 |
| `npm run test:e2e` (all specs) | **18 passed** in each of 3 runs; `f12-submission-filter.spec.ts` also 3/3 alone |
| `python -m unittest discover -s deploy/tests` | **17 OK** |
| `npm run test:perf --prefix server` (TEST-11-09, 20 × 10 × 3, 5 warm-up + 30 measured) | PASS. p95 / max (ms): `/api/reports/summary` 15.9 / 16.6, `/api/board` 14.7 / 14.7, **`/api/submissions` 31.5 / 34.7** (600 rows unfiltered), `/api/teams/:id/milestones` 10.4 / 11.5. Machine: Intel i5-11400H, 12 cores, 16 GB, Windows 10.0.26300, Node v24.14.0 |

**Self-review probes** (not committed; `.planning/sprint3/f12/`):

- SQL statements per request (Prisma query log, including the two of `authenticate`): no filter 7, `teamId` 8, `milestoneId` 8, all three filters 9, `status` 7 — the same for 2 teams (12 versions) and 20 teams (120 versions).
- 25 unusual query strings against the real database: NUL, trailing/leading spaces, `REVIEWED`, full-width digit, 5000-digit id, `__proto__` / `constructor` / `hasOwnProperty` keys, nested and indexed brackets, `Submitted%2Blate`, broken percent-encoding — every response was `400 INVALID_FILTER`, `404 NOT_FOUND` or `200`, never `500`. A 20 kB query string gets `431` from Node's header limit before the app (the same for every route).
- Browser (dev build, throwaway database): Back/Forward restores filters and list; a hand-edited URL with an empty value and an orphan `milestoneId` is cleaned with `replace` (Back does not return to it); invalid status and out-of-range team show the alert and choosing a team recovers; changing the team drops the milestone and reloads its options; 320 px with a 22 px root font has no horizontal scrolling. The list request is sent twice on the first load in the dev build only (React `StrictMode`).
- Built single-container app (`CLIENT_DIST_DIR`): `/supervisor/submissions` (with a query string) serves the client; `/api/submissions` and `/api/submissions/` answer `401` JSON without a token.
