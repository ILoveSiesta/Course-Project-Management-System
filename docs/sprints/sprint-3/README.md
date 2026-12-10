# Sprint 3 Contracts, Progress and Remaining Work

| Version | Date | Author(s) | Change |
|---|---|---|---|
| 0.1 | 2026-11-23 | ILoveSiesta | Sprint 3 status at the release candidate `v0.3.0` (#107): contracts, implemented progress, defect fixes, Product Definition of Done and the remaining-work plan to 13 Dec |
| 0.2 | 2026-12-02 | ILoveSiesta | Status after `v0.3.0` was released and deployed (#110): PR numbers of #107/#85, F-13 post-deployment checks, release item of the Definition of Done, #85 done in §5, and new targets after the final examinations (the 2–6 Dec targets were missed) |
| 0.3 | 2026-12-03 | ILoveSiesta | F-11 and SR-05 status after #113 |
| 0.4 | 2026-12-03 | ILoveSiesta | F-12 and SR-05 status after #114; §2 F-10 row Tested (PR #123 had not updated it) and F-11 row TEST-11-09 count corrected (phet526 review notes) |
| 0.5 | 2026-12-03 | phet526 | Close TD-02 (NFR-05 forced 5xx error shape) in §5 (#116) (renumbered from 0.4: PR #125 (F-12) used 0.4 first) |
| 0.6 | 2026-12-03 | phet526 | Mark SR-06 / NFR-11 Tested and close TD-03 in §5 (#115) |
| 0.7 | 2026-12-03 | ILoveSiesta | Close TD-01 (browser E2E for the Sprint 2 and 3 screens) in §5 (#117) (renumbered from 0.6: PR #127 (NFR-11) used 0.6 first) |
| 0.8 | 2026-12-03 | ILoveSiesta | Final release preparation `v1.0.0` (#119): §1 PRs after `v0.3.0`; §2 F-10..F-12 merged and re-run on the release-preparation code; §3 and §4.2 the final regression; §5 status of every item; §6.2 known limitations at the final release |
| 0.9 | 2026-12-03 | phet526 | Record `TEST-08-19` test timing fix (#130, `54a87af`) in §1 and §5, remove the resolved `TEST-08-19` row from §6.2 Known limitations (recorded in `docs/change-register.md` §3), and update #119 PR/merge (`#129` → `44388ba`) in §1 |
| 0.10 | 2026-12-10 | ILoveSiesta | Partner re-test of `v1.0.0` done (#118, Accepted with documented minor limitations); §1 and §5 the fix for its Minor finding #133 and the planned `v1.0.1`; §2 F-10 evidence; §6.2 updated |
| 0.11 | 2026-12-10 | ILoveSiesta | `v1.0.1` release preparation (#135): §1 PR #134 merged and the `v1.0.1` issues; §4.3 regression on the release-preparation code |

Staging branch: `sprint-3`, opened from the Sprint 2 release `v0.2.0` (`7c3a970`) on 2026-11-21 (#81, PR #82). It
stays open until the final release `v1.0.0`. Scope and dates: [`../plan.md`](../plan.md) v0.7. Findings and
their status: [`../../change-register.md`](../../change-register.md).

Status values: **Planned** (contract only), **In progress**, **Implemented** (merged into `sprint-3`), **Tested**
(its STS tests pass on the release-candidate head), **Accepted** (independent acceptance on a deployed release).

## 1. Contracts, issues and reviewed PRs

Each contract was committed before its tests and implementation. Every PR targets `sprint-3`, was approved by
the other student before merging, and was merged with a merge commit.

| Feature / work | Contract | Issue | PR | Author → reviewer | Merge commit on `sprint-3` |
|---|---|---|---|---|---|
| Setup: `sprint-3` staging, CI trigger, plan v0.7 | — | #81 | #82 | ILoveSiesta → phet526 | `4767ef5` |
| Lab 7 records (metrics, release readiness, debt, retrospective) | — | #70 | #86 | phet526 → ILoveSiesta | `85deef2` |
| F-13 Team management | [`F-13-team-management.md`](F-13-team-management.md) (v0.1–v0.12 in #83; v0.13–v0.14 in #102) | #83 | #88 | phet526 → ILoveSiesta (5 rounds of requested changes, then approve) | `c553148` |
| F-10 Progress board, F-11 Summary report, F-12 Submission filter (contracts only) | [`F-10-progress-board.md`](F-10-progress-board.md) v0.2, [`F-11-summary-report.md`](F-11-summary-report.md) v0.1, [`F-12-submission-filter.md`](F-12-submission-filter.md) v0.2 | #84 | #87 | ILoveSiesta → phet526 | `8f92f5a` |
| Defect fixes #89, #90, #92, #93, #94, #100, #102, #103 | Revisions of the affected contracts (see the register) | see register | #98, #91, #99, #97, #104, #101, #105, #106 | see register | `9b05789`, `9aebc93`, `77ef742`, `1c92061`, `326e66a`, `910a424`, `cef176a`, `f0041ff` |
| Release preparation (this file, register, documents, footer `CPMS v0.3.0`) | — | #107 (split from #85) | #108 | ILoveSiesta → phet526 | `cc34181` |
| Release `sprint-3` → `main`, tag `v0.3.0`, deployment checks | — | #85 | #109 | ILoveSiesta → phet526 | `72b589a` on `main` (tag `v0.3.0`) |
| Status after `v0.3.0` (this file v0.2, register v0.2) | — | #110 | #111 | ILoveSiesta → phet526 | `e4b4dc4` |
| Definition of Done items ticked with evidence | — | #121 | #122 | ILoveSiesta → phet526 | `910b75c` |
| F-10 Progress board | [`F-10-progress-board.md`](F-10-progress-board.md) | #112 | #123 | phet526 → ILoveSiesta (1 round of requested changes, then approve) | `1c4155b` |
| F-11 Summary report and NFR-10 performance test | [`F-11-summary-report.md`](F-11-summary-report.md) (v0.2 settles the PR #87 `groupBy` note) | #113 | #124 | ILoveSiesta → phet526 | `2924f29` |
| F-12 Submission filter | [`F-12-submission-filter.md`](F-12-submission-filter.md) (v0.3 settles the two PR #87 notes) | #114 | #125 | ILoveSiesta → phet526 | `2366b64` |
| TD-02 NFR-05 forced 5xx shape | — | #116 | #126 | phet526 → ILoveSiesta (1 round of requested changes, then approve) | `ea9ef38` |
| TD-03 NFR-11 viewport suite | — | #115 | #127 | phet526 → ILoveSiesta (1 round of requested changes, then approve) | `3936f1e` |
| TD-01 cross-sprint E2E journey | [`E2E-cross-sprint-journey.md`](E2E-cross-sprint-journey.md) | #117 | #128 | ILoveSiesta → phet526 | `2411b8e` |
| Final release preparation (footer `CPMS v1.0.0`, documents, UAT plan v0.5) | — | #119 | #129 | ILoveSiesta → phet526 | `44388ba` |
| Test timing fix for `TEST-08-19`, `TEST-03-29`, `TEST-13-22`, `TEST-07-09` (`RouteStateReset.test.tsx`) | — | #130 | this PR | phet526 → ILoveSiesta | — |
| Final release `sprint-3` → `main`, tag `v1.0.0`, deployment checks | — | #120 | #132 | ILoveSiesta → phet526 | `1e7e930` on `main` (tag `v1.0.0`) |
| Partner finding #133: scrolled supervisor progress board (F-10 v0.6) | [`F-10-progress-board.md`](F-10-progress-board.md) | #133 | #134 | ILoveSiesta → phet526 | `54daf50` |
| Fix release preparation (footer `CPMS v1.0.1`, UAT plan v0.6 re-test note) | — | #135 | this PR | ILoveSiesta → phet526 | — |
| Fix release `sprint-3` → `main`, tag `v1.0.1`, partner re-test, deployment checks | — | #136 | planned | ILoveSiesta, phet526 | — |

## 2. Sprint 3 feature status

| Feature | Requirements | AC | Status | Evidence |
|---|---|---|---|---|
| F-13 Team management | FR-07, BR-10, BR-14, NFR-08 | AC-13-01..AC-13-15 | **Tested**; post-deployment checks on `v0.3.0` PASS (PD3-10, PD3-11, PD3-13, PD3-15, and NFR08-01/02 after a redeploy that ran the seed; #85 comment 7130573242). Independent acceptance by the partner team is planned on the final release (§5) | Contract `26b20bc` → RED `eae26bf` (server 11 failed: routes and validation functions missing) → implementation `0f39b85`. Fixes found in review followed the same order: RED `a1632b9` (case-insensitive duplicate names, INT4 ids, concurrent creation) and RED for TEST-13-19 (`cpms-migrate` seed re-run restoring removed memberships) before each fix. TEST-13-01..TEST-13-20 pass on `1397c2e` (CI 45005779308); TEST-13-21 (#94) and TEST-13-22 (#102) added later. E2E `e2e/f13-team-management.spec.ts` |
| F-10 Progress board | FR-21 | AC-10-01..AC-10-08 | **Tested** on `4acbc3f` (#112, PR #123 merged `1c4155b`); released in `v1.0.0` and re-tested by the partner team (UAT-12 PASS with Minor finding #133); AC-10-08 added for #133 (RED `cf3d5cb` → GREEN `105190d`) | RED `a4c3561` (CI `46928796008`) → GREEN `af2fb03` (CI `46929513964`); TEST-10-01..TEST-10-08 pass; review fixes `d53681b`, `4acbc3f` |
| F-11 Summary report | FR-22, NFR-10 | AC-11-01..AC-11-08 | **Tested** on `61d2356`, re-run with F-10 merged on `e13f745` (#113, PR #124 merged `2924f29`); re-run on the release-preparation code (§4.2); ships in `v1.0.0` | Contract v0.2 `a443a82` → RED `6a077cb` → GREEN `764d6b9`; TEST-11-01..08 and TEST-11-10 pass; TEST-11-09 measured for 3 of 4 endpoints on `e13f745` and for all 4 on `3a33af1` (with F-12, #114) |
| F-12 Submission filter | FR-23 | AC-12-01..AC-12-10 | **Tested** on `3a33af1` (#114, PR #125 merged `2366b64`); re-run on the release-preparation code (§4.2); ships in `v1.0.0` | Contract v0.3 `d448bc8` → RED `c9c5b21` → GREEN `3a33af1`; TEST-12-01..TEST-12-11 pass |
| SR-05 Performance (NFR-10) | NFR-10 | AC-11-08 | **Tested** for all 4 endpoints on `3a33af1`: p95 `/api/reports/summary` 15.9 ms, `/api/board` 14.7 ms, `/api/submissions` 31.5 ms, `/api/teams/:id/milestones` 10.4 ms (limit 500 ms) | `npm run test:perf --prefix server`; on the release-preparation code `2cd260e`: p95 summary 16.6 ms, board 17.9 ms, submissions 30.0 ms, team milestones 12.3 ms (§4.2) |
| SR-06 Responsive UI (NFR-11) | NFR-11 | AC-10-07, AC-11-07, AC-12-08 + existing screens | **Tested** on `b331a23` / `ca9b959` (#115): all 12 Sprint 1–3 screens pass at 375 px and 1280 px without horizontal scroll with 80-char unbroken titles (24 screenshots, 3× CI runs `47059901658`, `47060508329`, `47061019117` + `ca9b959` `47068381866`) | `e2e/nfr11-viewport.spec.ts` (`TEST-NFR11-01`), `e2e/issue54-text-wrapping.spec.ts`, `e2e/f08-grade-double-click.spec.ts`, `e2e/sprint3-board-report.spec.ts` (`TEST-10-08`), `e2e/f11-summary-report.spec.ts` (`TEST-11-08`), `e2e/f12-submission-filter.spec.ts` (`TEST-12-08`) |

**Hardening in Sprint 3:** eight defect issues with eleven finding IDs were triaged, revised in the contracts,
fixed test-first and reviewed in Sprint 3 (register §3). All of them were re-tested on the deployed `v0.3.0` and are Resolved (register §3, #85).

## 3. Sprint 1 continuity

The original Sprint 1 critical journey (TEST-E2E-01) and the rejection journey (TEST-E2E-02) run in
`npm run test:e2e` on every release-preparation code: 15 passed in each of 3 runs for `v0.3.0` (§4.1) and 20 passed in each of 3 runs for `v1.0.0` (§4.2). The same journey was checked by hand on the public URL
after `v0.3.0` was deployed: PD3-04..PD3-06 PASS (#85 comment 7130573242).

## 4. Product Definition of Done

### 4.1 Release candidate `v0.3.0`

Checked on `chore/v0.3.0-rc-prep` (#107). The same checks were run again on the release commit `72b589a` on `main`
with the same counts (#85 comment 7097261900).

- [x] Sprint 2 features complete (`v0.2.0`); Sprint 3 contracts for every remaining baseline feature (F-10..F-13)
- [x] At least one Sprint 3 workflow implemented and tested: F-13 team management
- [x] Contracts committed before tests, tests before implementation, for F-13 and every defect fix (§1, register)
- [x] Teammate-reviewed PRs merged into `sprint-3` with passing CI `test-and-docker`
- [x] Integration checks on the release-preparation code (`3143200` = `sprint-3` `f0041ff` + the footer change; the rest of #107 is documents only): `npm run build` OK; `npm test` server **210 passed** (30 files) and client **65 passed** (17 files); `npm run test:e2e` **15 passed** in each of 3 runs on a throwaway database (ports 3197/5197, including TEST-E2E-01/02); `python -m unittest discover -s deploy/tests` **17 OK**; 0 failed, 0 skipped
- [x] Documents current: SRS, features, System SDS, traceability, contracts, change register, contribution table, AI-use declaration
- [x] Release PR `sprint-3` → `main` reviewed and merged, tag `v0.3.0`, Deploy demo run green, post-deployment checks and defect re-tests on the public URL (#85: PR #109 → `72b589a`, Deploy demo runs 45149777839 and 45198256294, revision `cpms-00011-hwv`; checks in #85 comments 7097261900, 7104098090, 7130573242, 7130769468)

### 4.2 Final release `v1.0.0`

Checked on `chore/v1.0.0-prep` (#119). The code is `2cd260e` (= `sprint-3` `2411b8e` + the footer change); the rest of #119 is documents only. The same checks run again on the release commit on `main` in #120.

- [x] Every baseline feature F-01..F-13 implemented, with a contract committed before its tests and the tests before the implementation (§1, Sprint 1 and Sprint 2 READMEs); every requirement has a status in `docs/traceability.md`
- [x] Teammate-reviewed PRs merged into `sprint-3` with passing CI `test-and-docker` (§1)
- [x] Lab 7 technical debt TD-01..TD-03 closed on `sprint-3` (register §3.1)
- [x] Integration checks on the release-preparation code: `npm run build` OK; `npm test` server **232 passed** (35 files) and client **77 passed** (20 files); `npm run test:e2e` **20 passed** in each of 3 runs on a throwaway database (ports 3197/5197; includes TEST-E2E-01/02/03 and TEST-NFR11-01); `python -m unittest discover -s deploy/tests` **17 OK** (the optional signed-in smoke step is skipped by design); `npm run test:perf --prefix server` NFR-10 p95 at most 30.0 ms (limit 500 ms); 0 failed, 0 skipped in the suites. In the first client run, TEST-08-19 failed once while the machine also ran a browser test session (a test timing issue, register §4); the client suite then passed 3 times (77/77) and TEST-08-19 alone 5 times.
- [x] UAT plan v0.5 (`docs/labs/lab-06/uat-plan.md`): Lab 6 cases UAT-01..UAT-07 kept, UAT-08..UAT-14 added for the journeys changed after Lab 6; Product Team dry run of all 14 cases on the release-preparation code: 14 passed in one run on a throwaway database (automated with Playwright) (not independent UAT)
- [x] Documents current: SRS, features, System SDS, traceability, contracts, change register, contribution table, AI-use declaration, README
- [ ] Release PR `sprint-3` → `main` reviewed and merged, tag `v1.0.0`, Deploy demo run green, post-deployment checks and data kept after a redeploy (NFR-08) on the public URL (#120)
- [ ] README fresh setup on another machine (NFR-07), checked by the reviewer (#120)
- [ ] Independent re-test by the partner team on the deployed `v1.0.0` with tester and release ID (#118)

### 4.3 Fix release `v1.0.1`

`v1.0.1` = `v1.0.0` + the fix for the partner finding #133 (PR #134) + footer `CPMS v1.0.1`. Checked on `chore/v1.0.1-prep` (#135), code `585523d`: `npm run build` OK; `npm test` server **232 passed** (35 files) and client **77 passed** (20 files); `npm run test:e2e` **21 passed in 5 of 6 runs; in 1 run TEST-08-23 (c) timed out on a blank page from the local Vite dev server (the known local-environment issue, register §4), then 21 passed in each of the next 3 runs** on a throwaway database (ports 3197/5197); `python -m unittest discover -s deploy/tests -p "test_*.py"` **17 OK**; `npm run test:perf --prefix server` NFR-10 p95 summary 14.8 ms, board 15.3 ms, submissions 30.2 ms, team milestones 11.6 ms (limit 500 ms); apart from that one run, 0 failed and 0 skipped. The release, the partner re-test of #133, the post-deployment checks, NFR-08 and NFR-07 are done on the released `v1.0.1` (#136); the unticked items of §4.2 move there.

## 5. Remaining work to the final release (13 Dec)

Owners and dates were first planned at the release candidate (v0.1 of this file) to finish F-10..F-12 before
the final examinations. That did not happen: the targets of 2–6 Dec were missed and no Sprint 3 feature work was
merged between `v0.3.0` and 2 Dec. The work is re-planned for after the examinations (from 9 Dec), with F-10 and
F-11 first because the stakeholder brief names progress boards and summary/report views. The partner team's
re-test needs one day on the final release, and the last day is kept for the video and the PDF. The dates below
are targets, not commitments.

| Item | Current status (tested commit) | Remaining action | Owner | Depends on | Target |
|---|---|---|---|---|---|
| #85 release `v0.3.0` | **Done** on 2026-11-24: `72b589a`, revision `cpms-00011-hwv` (§4, register §3) | — | ILoveSiesta (release), phet526 (review, signed-in checks) | #107 merged | 28 Nov (met) |
| F-10 Progress board (AC-10-01..07) | **Done** (#112, PR #123 → `1c4155b`) | — | phet526 | F-09 (done) | 9 Dec (met 3 Dec) |
| F-11 Summary report + NFR-10 (AC-11-01..08) | **Done** (#113, PR #124 → `2924f29`; the `groupBy` note settled in contract v0.2) | — | ILoveSiesta | F-08, F-09 (done) | 9–10 Dec (met 3 Dec) |
| F-12 Submission filter (AC-12-01..10) | **Done** (#114, PR #125 → `2366b64`; both PR #87 notes settled in contract v0.3) | — | ILoveSiesta | F-09 (done) | 10 Dec (met 3 Dec) |
| NFR-11 viewport checks (TD-03) | **Done** (#115, `b331a23` → `ca9b959`, CI `47059901658`, `47060508329`, `47061019117`, `47068381866`): all 12 student and supervisor screens pass at 375 px and 1280 px with 80-char unbroken titles (24 screenshots) | — | phet526 | F-10..F-12 merged | 10 Dec (met 3 Dec) |
| TD-01 browser E2E for Sprint 2 and 3 screens | **Done** (#117, `e6d3142`): `TEST-E2E-03` (`e2e/sprint2-3-journey.spec.ts`) goes through F-05..F-12 and removes its own data; full E2E suite 19 passed ×3 | — | ILoveSiesta | F-10..F-12 merged | 11 Dec (met 3 Dec) |
| TD-02 NFR-05 forced 5xx shape | **Done** (#116, `cdeb96b`, CI `47044774251`): covered by `TEST-90-13`, `TEST-01-15`, `TEST-01-15u`, and `TEST-NFR05-01` (`server/tests/unit/error-shape.test.ts`) | — | phet526 | — | 10 Dec (met 3 Dec) |
| Rare test failures not reproduced | E2E "Failed to fetch" / "Cannot reach the server": TEST-13-15 1 of 69 runs (`c553148`), TEST-E2E-03 1 of about 70 runs (#117); not seen again in 60+ further runs each. UI test TEST-08-19 timing issue was fixed in #130 (`54a87af`, register §3) | Watch E2E in every regression; open a defect with the log if a failure is seen again | ILoveSiesta, phet526 | — | each release |
| Independent UAT re-test (Final §3.4) | Lab 6 cases UAT-01..07 accepted on `v0.1.2`; UAT plan v0.5 with UAT-08..UAT-14 ready and dry-run (#119) | **Done on `v1.0.0`** (2026-12-09/10, #118): UAT-01..UAT-14 PASS, Accepted with documented minor limitations; Minor finding #133 fixed on this PR → `v1.0.1`, then the partner re-tests the UAT-12 board step | ILoveSiesta, phet526 | `v1.0.0` deployed (#120) | 12 Dec (met 10 Dec; re-test of `v1.0.1` 12 Dec) |
| Final release `v1.0.0`, demonstration video, final PDF | Release preparation #119 (#129 → `44388ba`); #130 (this PR) | Release PR, deploy, post-deployment checks (#120); video with both students; final report | ILoveSiesta, phet526 | All items above | release 11 Dec; video and PDF 13 Dec (was 12–13 Dec) |

## 6. Known limitations

### 6.1 At the release candidate `v0.3.0`

The first three rows are resolved for `v1.0.0` (§2, register §3.1); the last one still applies (§6.2).

| Item | Impact | Planned |
|---|---|---|
| F-10, F-11, F-12 not implemented (contracts only) | No progress board, summary report or submission filter in `v0.3.0` | §5 |
| NFR-10 not measured | Response times with the NFR-10 data size are not shown | §5 (with F-11) |
| Responsive layout checked by E2E only for the #54 card wrapping and the F-08 Grade card | Other screens are not checked automatically at 375 px | §5 (NFR-11) |
| E2E tests and local browser checks leave timestamped data in the dev database | Repeated runs add milestones, submissions and teams to the dev data | Accepted (as in Sprints 1 and 2) |

### 6.2 At the final release preparation `v1.0.0`

| Item | Impact | Plan |
|---|---|---|
| Partner re-test of the `v1.0.1` fix (#133) not done yet | Acceptance of `v1.0.0` is recorded (Accepted with documented minor limitations); the board fix still needs the partner's re-test | Re-test of the UAT-12 board step on `v1.0.1` (#118) |
| Rare test failures not reproduced (§5) | A regression run can fail once without a product fault | Watch; a recurrence with a log becomes a defect issue |
| No delete operation for milestones, submissions, feedback or teams (by design, SRS) | Test data stays on the deployed release (our checks and UAT runs use their own named milestones and teams) | Accepted |
| E2E tests and local browser checks leave timestamped data in the dev database (TEST-E2E-03 removes its own) | Repeated runs add milestones, submissions and teams to the dev data | Accepted (as in Sprints 1 and 2) |
