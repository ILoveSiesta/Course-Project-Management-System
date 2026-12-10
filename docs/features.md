# Feature Inventory

| Version | Date | Author(s) | Change |
|---|---|---|---|
| 0.1 | 2026-11-03 | | Document skeleton |
| 0.2 | 2026-11-04 | ILoveSiesta | Full inventory for Sprints 1–3 based on SRS v0.3 and SDS v0.2 |
| 0.3 | 2026-11-04 | phet526 | F-01 status updated to Implemented |
| 0.4 | 2026-11-05 | ILoveSiesta | F-02 status updated to Implemented |
| 0.5 | 2026-11-06 | phet526 | F-03 status updated to Implemented |
| 0.6 | 2026-11-06 | ILoveSiesta | F-04 status updated to Implemented |
| 0.7 | 2026-11-06 | ILoveSiesta | F-13 no longer waits for TA confirmation (D-06 Agreed) |
| 0.8 | 2026-11-06 | phet526 | Sprint 1 E2E journeys (#6) implemented and verified |
| 0.9 | 2026-11-06 | ILoveSiesta | Revision numbers 0.7–0.8 renumbered (0.6 was used twice) |
| 1.0 | 2026-11-21 | ILoveSiesta | F-05 status updated to Implemented (#62) |
| 1.1 | 2026-11-21 | ILoveSiesta | F-03 description: 7-day late window (CHG-03, Lab 7 change request #59); change in progress |
| 1.2 | 2026-11-21 | ILoveSiesta | F-03 7-day window implemented on the feature branch (`8259688`, #59) |
| 1.3 | 2026-11-21 | ILoveSiesta | F-06 status updated to Implemented (#63) |
| 1.4 | 2026-11-21 | ILoveSiesta | F-08 status updated to Implemented (#66) |
| 1.5 | 2026-11-21 | phet526 | F-07 status updated to Implemented (#64) |
| 1.6 | 2026-11-21 | phet526 | F-09 status updated to Implemented (#67) |
| 1.7 | 2026-11-22 | phet526 | F-13 status updated to Implemented (#83) |
| 1.8 | 2026-11-22 | ILoveSiesta | F-10, F-11, F-12: contracts written (#84), status Contract; implementation after Deliverable 2 (renumbered from 1.7 after F-13 PR #88 took 1.7) |
| 1.9 | 2026-11-23 | ILoveSiesta | Release candidate `v0.3.0` (#107): statuses use the defined values with their evidence (Sprint 1 accepted in Lab 6, Sprint 2 tested and released in `v0.2.0`, F-13 tested, F-10..F-12 planned with contracts); intro no longer says Sprint 2–3 are unspecified |
| 2.0 | 2026-12-02 | phet526 | F-10 Progress board status updated to Tested (#112, `af2fb03`, CI `46929513964`) |
| 2.1 | 2026-12-03 | ILoveSiesta | F-11 status Tested (#113, not yet released) (renumbered from 1.10: PR #123 (F-10) used 2.0 first) |
| 2.2 | 2026-12-03 | ILoveSiesta | F-12 status Tested (#114, `3a33af1`, not yet released) |
| 2.3 | 2026-12-03 | ILoveSiesta | Final release preparation `v1.0.0` (#119): F-10, F-11, F-12 statuses name the merge commits on `sprint-3` and the release they ship in; F-11 no longer says NFR-10 is measured for 3 of 4 endpoints; SR-05, SR-06 verification issues |
| 2.4 | 2026-12-10 | ILoveSiesta | F-10: partner re-test of `v1.0.0` (#118) and the fix for its Minor finding #133 (contract v0.6) |

Requirement IDs refer to `docs/srs.md`. Every feature has a GitHub issue and an engineering contract in
`docs/sprints/sprint-1/`, `docs/sprints/sprint-2/` or `docs/sprints/sprint-3/`. Defect fixes are listed in
`docs/change-register.md`.

Status values: **Planned** (contract only) · **In progress** · **Implemented** (merged) · **Tested** (STS tests pass on the release candidate) · **Accepted** (independent acceptance on a deployed release)

## 1. Product features

| Feature | Name | Description | Requirements | Depends on | Sprint | Issue | Status |
|---|---|---|---|---|---|---|---|
| F-01 | Authentication and team data | Login, logout, current user, role guard; models User, Team, TeamMembership, SupervisorAssignment, RevokedToken; seed data | FR-01–FR-04, BR-10 (seed), NFR-01, NFR-04 | — | 1 | #2 | Accepted (Sprint 1 slice, partner UAT on `v0.1.2`) |
| F-02 | Team view and milestone creation | Student sees own team; supervisor lists assigned teams; supervisor creates milestones for assigned teams; milestone lists | FR-05, FR-06, FR-08, FR-09, BR-01–BR-04 | F-01 | 1 | #3 | Accepted (Sprint 1 slice, partner UAT on `v0.1.2`) |
| F-03 | Submission and versions | Student submits title/description/link; resubmission creates versions (max 3); late flag and days late; late submissions accepted for at most 7 days (CHG-03); view submissions | FR-12–FR-14, BR-01, BR-02, BR-05–BR-08, NFR-06 | F-02 | 1 (CHG-03: Lab 7) | #4; #59 | Accepted (Sprint 1 slice, partner UAT on `v0.1.2`); 7-day window tested and released in `v0.2.0` (#59) |
| F-04 | Feedback | Supervisor records append-only feedback on a submission version; team sees feedback | FR-16, FR-17, BR-01–BR-03, BR-09 | F-03 | 1 | #5 | Accepted (Sprint 1 slice, partner UAT on `v0.1.2`) |
| F-05 | Milestone editing and deadline extension | Edit title/description; extend deadline only | FR-10, BR-13 | F-02 | 2 | #62 | Tested (released `v0.2.0`) |
| F-06 | Milestone for several teams | Create the same milestone for several assigned teams in one action | FR-11, BR-04 | F-02 | 2 | #63 | Tested (released `v0.2.0`) |
| F-07 | Revision history | Full version history per team–milestone with feedback on each version | FR-15, BR-09 | F-03, F-04 | 2 | #64 | Tested (released `v0.2.0`) |
| F-08 | Grades and release | Record a grade per team–milestone; release grades; students see released grades only | FR-18, FR-19, BR-11 | F-03 | 2 | #66 | Tested (released `v0.2.0`) |
| F-09 | Team–milestone status | Derived status (Not submitted, Overdue, Submitted, Submitted late, Reviewed) shown on lists | FR-20, BR-12 | F-03, F-04 | 2 | #67 | Tested (released `v0.2.0`) |
| F-10 | Progress board | Student: own team's milestones by status; supervisor: teams × milestones board | FR-21 | F-09 | 3 | #84 (contract); #112 | Tested (`af2fb03`, CI `46929513964`; merged PR #123 → `1c4155b`; released in `v1.0.0`); partner UAT-12 PASS with Minor finding #133, fixed for `v1.0.1` (contract v0.6) |
| F-11 | Supervisor summary report | Per-team counts by status, late submissions, average released grade | FR-22, NFR-10 | F-08, F-09 | 3 | #84 (contract), #113 | Tested (on `61d2356` and, with F-10 merged, `e13f745`; merged PR #124 → `2924f29`; ships in `v1.0.0`, #120; contract `docs/sprints/sprint-3/F-11-summary-report.md`) |
| F-12 | Submission filtering | Filter supervisor submission list by team, milestone and status | FR-23 | F-09 | 3 | #84 (contract), #114 | Tested (on `3a33af1`; merged PR #125 → `2366b64`; ships in `v1.0.0`, #120; contract `docs/sprints/sprint-3/F-12-submission-filter.md`) |
| F-13 | Team management | Supervisor creates teams they supervise and manages members (D-06) | FR-07, BR-10, BR-14 | F-01 | 3 | #83 | Tested (released in `v0.3.0`, #85) |

## 2. System responsibilities (cross-cutting)

These are not user features; they are established in one sprint and re-verified whenever a feature adds endpoints or screens.

| ID | Responsibility | Requirements | Established | Re-verified |
|---|---|---|---|---|
| SR-01 | Access control: authentication on every protected endpoint, role checks and record scope in services | BR-01, BR-02, BR-03, NFR-02, NFR-03 | Sprint 1 (F-01 middleware; F-02–F-04 scope checks) | Every feature that adds an endpoint |
| SR-02 | Safe and understandable errors: JSON error shape without internals; UI shows the reason | NFR-05, NFR-12 | Sprint 1 (skeleton + F-01–F-04) | Every feature |
| SR-03 | Delivery pipeline: Docker image, CI checks on PRs, GCP deployment with durable database | NFR-08, NFR-09 | Sprint 2 (Lab 5) | Each release |
| SR-04 | Reproducible setup: README, `.env.example`, migrations and seed | NFR-07 | Sprint 1 (release of #6) | Each release |
| SR-05 | Performance of list and report endpoints | NFR-10 | Sprint 3 (with F-11, #113; all four endpoints with F-12, #114) | Final release (#119) |
| SR-06 | Responsive UI at phone and desktop widths | NFR-11 | Sprint 3 (`TEST-NFR11-01`, #115) | Final release (#119) |

## 3. Sprint 1 verification work

| Item | Purpose | Issue | Status |
|---|---|---|---|
| E2E journeys | Normal journey (supervisor creates milestone → student submits → supervisor gives feedback → student sees it) and one rejection journey; release checklist for `v0.1.0` | #6 | Implemented |
