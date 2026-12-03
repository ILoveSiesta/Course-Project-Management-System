# Sprint 2–3 Cross-Sprint E2E Journey Specification

> Closes technical debt TD-01 (`docs/labs/lab-07/release-readiness.md`): the Sprint 2 and 3 screens (F-05..F-12)
> were covered by Vitest unit/API/UI tests only. This specification adds one browser journey through them on the
> running stack (Issue #117). It continues the Sprint 1 E2E IDs of `docs/sprints/sprint-1/E2E-journeys.md`
> (AC-E2E-01..04, TEST-E2E-01..02). Commit order: this specification → the test → results (§5).

| Version | Date | Author(s) | Change |
|---|---|---|---|
| 0.1 | 2026-12-03 | ILoveSiesta | Initial specification (#117): AC-E2E-05..07, TEST-E2E-03, data and clean-up rules |
| 0.2 | 2026-12-03 | ILoveSiesta | §2 step 6 also checks the grade API from the student's session; §5 results (runs, mutations, clean-up, the rare fetch failure) |

## 1. Linked requirements and features

- **Features:** F-05 (edit/extend deadline), F-06 (milestone for several teams), F-07 (revision history), F-08 (grade and release), F-09 (derived status), F-10 (progress board), F-11 (summary report), F-12 (submission filter); with F-01..F-04 underneath (login, team view, submissions, feedback)
- **FR:** FR-10, FR-11, FR-14, FR-15, FR-16, FR-18, FR-19, FR-20, FR-21, FR-22, FR-23
- **BR:** BR-06 (versions numbered), BR-09 (feedback bound to one version), BR-11 (grade hidden until release, then locked), BR-12 (derived status), BR-13 (deadline can only be extended)
- **NFR:** NFR-08 is not claimed here (local stack only); NFR-12 (a rejection is explained in the form)

## 2. Journey design (`e2e/sprint2-3-journey.spec.ts`)

The journey runs in one Playwright test on the full stack (client, API, PostgreSQL), as the seed accounts
supervisor1 (Team Alpha and Team Beta) and student1 (Team Alpha). Every value is read from the screens; the API
is used only for the clean-up (§4).

1. **Report baseline (F-11):** supervisor1 opens **Summary report** and reads the Team Alpha and Team Beta rows (milestones, Not submitted, Reviewed, released grades).
2. **Milestone for two teams (F-06):** on Team Alpha's page supervisor1 ticks Team Beta, enters a title with the run's unique prefix and a deadline 7 days ahead, and creates the milestone. The page says "Milestone created for 2 teams: Team Alpha, Team Beta" and both teams list it.
3. **Deadline rule (F-05, BR-13):** on the Alpha milestone supervisor1 opens **Edit milestone**, sets the deadline 2 days earlier and saves → the form shows "The deadline can only be extended, not moved earlier" and the shown deadline is unchanged; then sets it 3 days later → saved, the new deadline is shown.
4. **Two versions (F-03, F-09):** student1 sees the milestone on **My team** with status **Not submitted**, submits version 1, then version 2; the list shows both versions, status **Submitted**, and the grade card says "Grade not released" (BR-11).
5. **Revision history (F-07):** student1 opens **View revision history**: "Total versions: 2 / 3", Version 2 first with **Latest**, then **Oldest first** puts Version 1 first.
6. **Feedback and grade (F-04, F-08):** supervisor1 adds feedback to version 2, saves grade 85 on Version 2 (student still sees "Grade not released", and `GET /api/milestones/:id/grade` from the student's own session returns `released: false` and no grade — the page alone would hide a leaked grade), then releases it; the card shows "Released" and the form is gone (locked).
7. **Student result (F-08, F-09):** student1 sees "85 / 100 (graded on Version 2)" and status **Reviewed** on My team.
8. **Board (F-10):** supervisor1's **Progress board** shows **Reviewed** for the Alpha milestone and **Not submitted** for the Beta milestone.
9. **Report (F-11):** compared with step 1: Team Alpha milestones +1, Reviewed +1, released grades +1; Team Beta milestones +1, Not submitted +1.
10. **Filter (F-12):** **Submissions** filtered by Team Alpha and the milestone shows exactly 2 versions (v2 **Latest**, **Reviewed**; v1 **Submitted**); adding Status **Reviewed** leaves only v2; after a reload the filters and the list are the same.

## 3. Acceptance criteria

| AC ID | Scenario | Given / When / Then |
|---|---|---|
| AC-E2E-05 | Cross-sprint workflow | Given the seed accounts, when a supervisor creates a milestone for two teams, extends its deadline, a student submits two versions, the supervisor gives feedback and releases a grade, then every screen of F-05..F-12 shows the persisted result: history with the latest version, grade and status for the student, board, report counts and the filtered submission list. |
| AC-E2E-06 | Rules inside the journey | Given that journey, when the deadline is moved earlier, then the edit form explains the rejection and the deadline is unchanged (BR-13); before the release the student sees no grade (BR-11); the version status filter returns only matching versions (F-12). |
| AC-E2E-07 | Test data clean-up | Given a run (passing or failing), when it ends, then the milestones it created (unique title prefix), their submissions, feedback and grade are removed from the database it used. |

## 4. Software Test Specification (STS)

| Test ID | AC | Level | Description | File |
|---|---|---|---|---|
| `TEST-E2E-03` | AC-E2E-05..07 | E2E | Steps 1–10 of §2 in one browser session per role; `afterAll` deletes the run's milestones (and their grade, feedback and submissions) by the unique title prefix through Prisma on the same `DATABASE_URL` as the server | `e2e/sprint2-3-journey.spec.ts` |

**Data and clean-up.** CPMS has no delete route for milestones, submissions, feedback or grades (by design,
SDS §2), so earlier E2E specs leave timestamped rows behind. This journey removes its own rows in `afterAll`,
which Playwright runs also after a failed test. The rows are found only by the run's unique title prefix
(`E2E-J <timestamp>-<random>`); nothing else is touched. `DATABASE_URL` is taken from the environment (CI,
throwaway databases) or from `server/.env`, which is what the dev server uses.

## 5. Definition of Done and evidence

- [x] Journey passes on a throwaway database in 3 consecutive runs (`e6d3142`, ports 3197/5197)
- [x] A run forced to fail in the middle still removes its data
- [x] Each step's assertion is shown to fail when the behaviour it checks is broken (mutation check)
- [x] Full regression: `npm run build`, `npm test`, `npm run test:e2e`, `deploy/tests`
- [x] `TEST-E2E-03` referenced in the STS of F-05..F-12 and in `docs/traceability.md` (2.36, renumbered from 2.35 after PR #127); TD-01 closed in `docs/sprints/sprint-3/README.md` (0.7, renumbered from 0.6)
- [ ] PR reviewed by phet526 (approve before merge) and merged into `sprint-3`

**Results on `e6d3142`** (throwaway databases; `.planning` scripts are not committed):

| Check | Result |
|---|---|
| `npx playwright test e2e/sprint2-3-journey.spec.ts` | **1 passed** in each of 3 runs (~8 s); clean-up removed 2 milestones each time |
| `npm run test:e2e` (all 19 tests) | **19 passed** in each of 3 runs |
| `npm run test:e2e` after merging `sprint-3` with NFR-11 (#127) (`f8df21b`, 20 tests) | **20 passed** in each of 3 runs; clean-up removed 2 milestones each time |
| `npm run build`; `npm test`; `deploy/tests` (on `9e6acfc`, no source change since) | OK; server **232**, client **77**; **17 OK**; 0 failed, 0 skipped |
| Forced failure after step 6, then rows with the run's prefix in the database | the run failed (1 failed), clean-up still ran; milestones / submissions / feedback / grades left: **0 / 0 / 0 / 0** (also 0 after a passing run) |
| Clean-up without `DATABASE_URL` (falls back to `server/.env`) and with a short prefix | removed 0 for an unknown prefix; a prefix shorter than 12 characters is refused |

**Mutation check** — one behaviour broken at a time, journey run on its own database; every one failed at the step that checks it:

| Mutation | Fails at |
|---|---|
| F-05: an earlier deadline is accepted (BR-13 check removed) | step 3, the rejection message |
| F-06: only this team gets the milestone | step 2, "Milestone created for 2 teams" |
| F-07: history opens oldest first | step 5, version 2 first |
| F-08: the API sends an unreleased grade to the student (BR-11) | step 6, the grade API check (the page itself still hides it, so this check was added) |
| F-09: feedback ignored in the status | step 7, Reviewed |
| F-10: board ignores the latest version | step 8, Reviewed on the board |
| F-11: report counts every milestone as without a submission | step 9, report deltas |
| F-12: `isLatest` always true | step 10, version 1 not Latest |

**Problems found and fixed in this test before review:** (1) right after a URL change the previous page (a team list with many milestones in the full suite) could still be shown, and the dashboard's "Team name" field matched a loose "Team" label — the journey now waits for each page's own heading and uses exact labels (`e6d3142`); (2) the first F-08 mutation was not caught, because the student page hides an unreleased grade even when the API sends it — step 6 now checks the API response too.

**Not explained:** once in about 70 runs the student dashboard showed "Cannot reach the server" (the browser's request failed) in the middle of the journey on a fresh dev stack — the same symptom as the single TEST-13-15 failure in Sprint 3. It did not happen again in 60 further runs with the API and Vite output captured (no proxy or server error logged). The journey now logs every failed request (`requestfailed`) so a recurrence shows which call failed and why.
