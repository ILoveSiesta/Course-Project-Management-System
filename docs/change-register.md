# Change and Defect Register

| Version | Date | Author(s) | Change |
|---|---|---|---|
| 0.1 | 2026-11-23 | ILoveSiesta | First register for the release candidate `v0.3.0` (#107): Sprint 1 baseline, approved baseline changes and every deployment, UAT, maintenance and review finding up to `sprint-3` @ `f0041ff` |
| 0.2 | 2026-12-02 | ILoveSiesta | Status after `v0.3.0` was released and deployed (#110): the eight Sprint 3 defect issues (#89, #90, #92, #93, #94 ×3, #100, #102, #103) set to Resolved with their re-tests on `v0.3.0` from #85; #59 re-checked on `v0.3.0`; §1 current release; §4 open items |
| 0.3 | 2026-12-03 | ILoveSiesta | Final release preparation `v1.0.0` (#119): §1 next release; §3.1 the Lab 7 technical debt TD-01..TD-03 and how each was closed after `v0.3.0` (#115, #116, #117, and NFR-10 in #113/#114); §4 open items and the independent re-test planned on `v1.0.0` (#118) |
| 0.4 | 2026-12-03 | phet526 | Record `#130` test timing defect fix (`54a87af`, PR #131) in §1, as a §3 Findings row (`Minor`, `Fixed, release pending`), and remove it from §4 Open items (`TEST-08-19`, `TEST-03-29`, `TEST-13-22`, `TEST-07-09` in `client/tests/RouteStateReset.test.tsx`) |
| 0.5 | 2026-12-10 | ILoveSiesta | Partner re-test of `v1.0.0` (#118): result in §4; §3 row for the Minor finding #133 (Supervisor progress board layout, fixed for `v1.0.1`); §1 current and next release; §4 open items, including the TA's advice on the rare E2E page-load failure |
| 0.6 | 2026-12-10 | ILoveSiesta | `v1.0.1` release preparation (#135): §1 next release with the merge of #133 and the release issues |

This register covers the deployment (Lab 5), UAT (Lab 6), maintenance (Lab 7) and review/audit findings. It
records the decision and the status of each finding: resolved or remaining, the release that contains the fix
or change, and the re-test outcome. Issues, triage comments, RED → GREEN commits and reviews are on GitHub
under the IDs given. Contract and test details are in `docs/sprints/` and `docs/traceability.md`.

## 1. Accepted Sprint 1 baseline

| Item | Value |
|---|---|
| Sprint 1 release (Deliverable 1) | `v0.1.0` = `25211ac` (6 Nov 2026) |
| Accepted Sprint 1 release (Lab 6) | `v0.1.2` = `9dd9239`, Deploy demo run 44744094900, Cloud Run revision `cpms-00008-qwd`; accepted without conditions by the partner team (YourMoneyOurMoney) on 2026-11-20 |
| Previous release on `main` | `v0.2.0` = `7c3a970` (Sprint 2), Deploy demo run 44915248527, revision `cpms-00009-w5t` |
| Previous release (Deliverable 2, Lab 7) | `v0.3.0` = `72b589a`, release PR #109, Deploy demo run 45149777839 (`cpms-00010-6x8`), then re-run 45198256294 with an empty `image_tag` (`cpms-00011-hwv`, the revision submitted for Deliverable 2) |
| Current release on `main` | `v1.0.0` = `1e7e930` (final release), release PR #132, Deploy demo run 47153382597, revision `cpms-00012-f25`; partner re-test UAT-01..UAT-14: Accepted with documented minor limitations (§4) |
| Next release | `v1.0.1` from `sprint-3`: fix for the partner finding #133 (§3; PR #134 → `54daf50`), release preparation #135, release #136; the partner re-tests the UAT-12 board step on it. (`v1.0.0` added F-10, F-11, F-12 (#112–#114), closed TD-01..TD-03 (§3.1) and contained the test-only fix #130) |
| Original critical journey | Supervisor creates a milestone → student submits → supervisor records feedback → student sees it (TEST-E2E-01, `e2e/sprint1-normal-journey.spec.ts`); rejection journey TEST-E2E-02 (4th version rejected). Both run in `npm run test:e2e` on every release candidate |

## 2. Approved baseline changes

| ID | Date | Affected requirement / feature | Change | Rationale | Approved by | Release | Status |
|---|---|---|---|---|---|---|---|
| CHG-01 | 2026-11-05 | SDS §3.2; UI of F-01, F-02; SR-06 | Shared stylesheet `client/src/theme.css`; no inline styles | Consistent UI across features (the TA asked for the shared style in Sprint 1) | ILoveSiesta (proposed); phet526 confirmed in the PR #9 review | `v0.1.0` | In force |
| CHG-02 | 2026-11-12 | SDS §7–§8; SR-03, NFR-08, NFR-09 | Migration/seed as a separate Cloud Run job; deploy on merge into `main` without manual approval; `/api/ready`; seed password from the environment | Course starter kit (Lab 5) | ILoveSiesta (proposed in #18); phet526 confirmed in the #18 PR review | `v0.1.1` | In force |
| CHG-03 | 2026-11-21 | BR-05, D-01, FR-12; F-03 contract v0.2 | Late submissions accepted for at most 7 × 24 h after the deadline; later ones `409 SUBMISSION_WINDOW_CLOSED` | Lab 7 maintenance change request #59 | TA Kantapat Suwannahong, 2026-11-21 13:20 ICT | `v0.2.0` | In force; re-checked on each release |

## 3. Findings

Status values:
- **Resolved:** the fix is merged and released, and the re-test passed.
- **Fixed, release pending:** the fix is merged into the staging branch but not released yet; the re-test on the deployed release is still to do.
- **Not a defect:** no code change was needed.
- **Open:** not fixed yet.

**Who ran the `v0.3.0` re-tests.** The defect re-tests RT-89..RT-103 were run on the deployed `v0.3.0` (revision
`cpms-00010-6x8`, 2026-11-23 21:24–21:30 ICT) by Claude Code in ILoveSiesta's session, in the desktop app's
browser pane. ILoveSiesta signed in to the tabs, and the agent never handled the password (#85 comment
7104098090). These are the team's own checks, not independent acceptance. RT-90b (server log) was run by
phet526 in the Cloud Run logs (#85 comment 7130573242). Independent re-tests by the partner team are planned
on the final release (`docs/sprints/sprint-3/README.md` §5).

| ID | Source | Affected requirement / feature | Decision (severity) | Fix / change (PR → merge commit) | Release | Re-test outcome | Status |
|---|---|---|---|---|---|---|---|
| LAB5-01 | Lab 5 deployment (release 1, #21) | NFR-09, SR-03 (release identification) | Accepted. The Deploy demo summary showed the digest of an image index (provenance attestation), not of the manifest that Cloud Run serves | PR #43: single-manifest build (`--provenance=false --sbom=false`) | `v0.1.1` (`53003a5`, run 43470205241, `cpms-00003-xkm`) | Release 2: one digest (`a1389661…`) in the run summary and the Cloud Run revision (`docs/labs/lab-05/deployment.md` v0.7, §6.4) | Resolved |
| #52 | Lab 6 UAT (partner team) | UAT-06 case text; BR-07 | Not a defect: the case reused the UAT-01 milestone, which had reached the 3-version limit | PR #53 → `a6d6526`: `uat-plan.md` v0.3 | `v0.1.2` (documents) | Manual re-test of UAT-06 v0.3 by the partner: PASS (2026-11-20) | Not a defect (closed) |
| #54 | Lab 6 UAT (partner team) | F-02/F-03 UI; NFR-11 | Accepted defect (Minor): long unbroken titles overflowed the card | PR #55 → `54c0717` (RED `044ea2a` → GREEN `d4590dc`) | `v0.1.2` (`9dd9239`) | Partner re-test of UAT-04 on `v0.1.2`: PASS | Resolved |
| #59 | Lab 7 change request | BR-05 / CHG-03; F-03 | Approved change | PR #71 → `c82a867` (contract), PR #72 → `feaafdb` (RED `f5deaf7` → GREEN `8259688`) | `v0.2.0` | Post-deployment on `cpms-00009-w5t`: up to 7 days late accepted (`Late (+3 d)`), more than 7 days → `409 SUBMISSION_WINDOW_CLOSED` with nothing stored (milestone 22), preserved Sprint 1 path PASS (#59 comments 7065262659, 7065624902, 7065804018). Re-checked on `v0.3.0` by phet526: L7-RT-01 milestone 22 shows no submit form (`cpms-00010-6x8`), L7-RT-02 `409 SUBMISSION_WINDOW_CLOSED` and L7-RT-02b nothing stored after reload (`cpms-00011-hwv`): PASS (#85 comments 7130573242, 7130769468) | Resolved |
| AC-01-10 (#65) | Deliverable 1 known limitation | BR-10 seed; F-01 | Accepted: missing automated test for the idempotent seed | PR #74 → `022acea` (TEST-01-14; test only, behaviour already correct) | `v0.2.0` | TEST-01-14 PASS in the `v0.2.0` regression | Resolved |
| #89 | Review of PR #88 (F-13) | F-06, NFR-05 | Accepted defect (Minor): team IDs above INT4 returned 500 instead of 404 | PR #98 → `9b05789` (RED `d76a7dc` → GREEN `09a5408`) | `v0.3.0` | RT-89 on `v0.3.0` (`cpms-00010-6x8`): `GET /api/teams/2147483648` and `POST /api/milestones` with `teamIds: [2147483648]` → 404 `NOT_FOUND` for both: PASS (#85 comment 7104098090) | Resolved |
| #90 | Review of PR #88 (F-13) | NFR-05, NFR-12; F-01..F-06, F-13 | Accepted defect (Medium): malformed requests, NUL / unpaired surrogates and years ≥ 10000 returned 500; a malformed login body was written to the log with the password | PR #91 → `9aebc93` | `v0.3.0` | On `v0.3.0`: RT-90a title with U+0000 and deadline year 10000 → 400, nothing stored: PASS; malformed JSON login body → 400 `BAD_REQUEST`: PASS (#85 comment 7104098090, #85 comment 7097261900); RT-90b failed login with a marker password, marker not found in the Cloud Run logs (`cpms-00011-hwv`, phet526): PASS (#85 comment 7130573242) | Resolved |
| #92 | Whole-system audit 2026-11-22 | F-01, NFR-02, NFR-04, NFR-05 | Accepted defect: a DB failure was reported as 401 (Major); logout race, login timing, password in log, static-file 4xx returned as 500 (Minor) | PR #99 → `77ef742` (pre-fix RED on `9b05789` src, GREEN `9eabab2`) | `v0.3.0` | RT-92 on `v0.3.0`: `Range: bytes=999999999-` → 416 and `If-Match: "nope"` → 412 (were 500): PASS (#85 comment 7104098090). The DB-failure part was **not run on production** (it needs Cloud SQL stopped, which the course forbids); it is covered by the automated tests on `72b589a` (server 210 passed) | Resolved |
| #93 | Whole-system audit 2026-11-22 | F-08, BR-11 | Accepted defect (Major): **Release grade** ignored unsaved changes and released the old grade | PR #97 → `1c92061` (RED `6cd2e11` → GREEN `f5a0912`; round 2 RED `25b0e18` → GREEN `36d0d99`) | `v0.3.0` | RT-93 on `v0.3.0`: unsaved score change → **Release grade** disabled with "Save the grade before releasing": PASS (#85 comment 7104098090) | Resolved |
| #94 DEF-DEADLINE | Whole-system audit 2026-11-22 | BR-04; F-02, F-05, F-06 | Accepted defect (Minor): impossible or non-ISO deadlines were stored as another date; a five-digit year crashed the forms | PR #104 → `326e66a` (RED `33d0cdf` → GREEN `6eeb7c5`) | `v0.3.0` | RT-94A on `v0.3.0`: deadlines `2026-02-30T10:00:00+07:00` and `2026-12-31T10:00:00` (no zone) → 400 `deadline: INVALID_DATE`, nothing stored: PASS (#85 comment 7104098090) | Resolved |
| #94 DEF-CLIENT-SESSION | Whole-system audit 2026-11-22 | FR-02, FR-03, FR-07, NFR-12; F-01, F-13 | Accepted defect (Minor): the client ended the session on non-401 errors, a failed logout looked successful, and raw connection errors were shown | PR #104 → `326e66a` (RED `5e687d5` → GREEN `a0f56b6`) | `v0.3.0` | RT-94B on `v0.3.0`: failed logout request → error shown, still signed in; after the network is restored, logout works: PASS (#85 comment 7104098090) | Resolved |
| #94 DEF-F03-CONTRACT | Whole-system audit 2026-11-22 | BR-08, FR-12; F-03 | Accepted defect (Minor): relative-looking links were accepted, the team name was missing on the student milestone page, and a documented `daysLate` check did not exist (contract corrected, no migration) | PR #104 → `326e66a` (RED `9430b8c` → GREEN `898447f`) | `v0.3.0` | RT-94C on `v0.3.0`: `example.com/x`, `/relative/path`, `javascript:alert(1)` rejected (form message and 400 `link: INVALID_URL`), team name shown in the header: PASS (#85 comment 7104098090) | Resolved |
| #100 | Review of PR #97 | F-08, BR-11 | Accepted defect (Major): **Release grade** published a grade that had changed after the page loaded | PR #101 → `910a424` (RED `5faff1d` → GREEN `cf7161b`) | `v0.3.0` | RT-100 on `v0.3.0`: **Release grade** from a stale tab refused with a message, current grade reloaded, `released: false`: PASS (#85 comment 7104098090) | Resolved |
| #102 | Review of PR #97 | F-02, F-03, F-05, F-07, F-08, F-13 | Accepted defect (Major): after Back/Forward a page kept the previous record's state, so Save, Release, Edit and Add member could act on a record other than the one shown | PR #105 → `cef176a` (RED `70315e0` → GREEN `b1a8eff`; tests extended in `822cd03`) | `v0.3.0` | RT-102 on `v0.3.0`: Back/Forward between milestones 24 and 23 shows only the current milestone's data, the unsaved draft is not carried: PASS (#85 comment 7104098090) | Resolved |
| #103 | Review of PR #97 | F-08, BR-11, NFR-11 | Accepted defect (Major): a double-click on **Save grade** at phone width could release the grade | PR #106 → `f0041ff` (RED `5342792` → GREEN `6523f7a`) | `v0.3.0` | RT-103 on `v0.3.0`: double-click **Save grade** at 375 px and 320 px → saved only, `released: false`: PASS (#85 comment 7104098090) | Resolved |
| #130 | #119 regression (PR #129) | TEST-08-19, TEST-03-29, TEST-13-22, TEST-07-09 (`client/tests/RouteStateReset.test.tsx`, tests of #102: F-08, F-03, F-13, F-07); product behaviour unaffected | Accepted test defect (Minor): checked `"Loading…"` synchronously right after `history.go` before the route re-rendered | PR #131 (`54a87af`; merge commit recorded at merge) | `v1.0.0` | 60 ms `popstate` delay: `4 failed → 6 passed`; removing each of the four route keys still fails its test; repeated runs (`10/10` file, `3/3` full `77/77` client, `8` parallel runs in review) and CI `47124862891` PASS | Fixed, release pending |
| #133 | Partner re-test of `v1.0.0` (UAT-12, Jirawat Rachatapramet, YourMoneyOurMoney, 2026-12-10) | F-10, FR-21, NFR-11 (AC-10-07, new AC-10-08) | Accepted defect (Minor): on `/supervisor/board` scrolled sideways, cells were drawn in the card padding left of the sticky `Team` column, long titles made the header row very tall, and a team without milestones lost its "No milestones yet" under the sticky column; statuses and links stayed correct | Contract `f273d43` (F-10 v0.6) → RED `cf3d5cb` → GREEN `105190d` (PR #134 → `54daf50`, reviewed by phet526) | `v1.0.1` (planned) | TEST-10-07 and TEST-10-09 pass after the fix (3 runs); partner re-test of the UAT-12 board step on `v1.0.1`: pending | Fixed, release pending |

Issue numbers #95 and #96 do not exist. The two Minor findings opened under those numbers on 2026-11-22 were
merged into #94 the same day, and the two issues were deleted. #94 keeps their content as `DEF-CLIENT-SESSION`
and `DEF-F03-CONTRACT`.

### 3.1 Technical debt from Lab 7

Recorded in `docs/labs/lab-07/release-readiness.md` (#70) when `v0.2.0` was declared ready. Each item was a known gap in
verification, not a wrong behaviour.

| ID | Gap (Lab 7) | Affected requirement | Closed by (issue, PR → merge commit on `sprint-3`) | Verification | Release | Status |
|---|---|---|---|---|---|---|
| TD-01 | Sprint 2 screens (F-05..F-09) had no browser E2E | FR-10, FR-11, FR-15, FR-19..FR-23 | #117, PR #128 → `2411b8e` | `TEST-E2E-03` (`e2e/sprint2-3-journey.spec.ts`) goes through F-05..F-12 in one browser journey; full E2E suite 20 passed ×3 on `f8df21b`; each of eight mutations (one per feature) makes it fail at that feature's step | `v1.0.0` | Fixed, release pending |
| TD-02 | NFR-05 forced 5xx error shape and NFR-10 response time not automated | NFR-05, NFR-10 | NFR-05: #116, PR #126 → `ea9ef38`; NFR-10: #113, PR #124 → `2924f29` and #114, PR #125 → `2366b64` | `TEST-NFR05-01` (`server/tests/unit/error-shape.test.ts`); `TEST-11-09` (`npm run test:perf --prefix server`), p95 of all four endpoints far below 500 ms (traceability NFR-10 row) | `v1.0.0` | Fixed, release pending |
| TD-03 | NFR-11 layout at 375/1280 px checked by hand on two screens only | NFR-11 | #115, PR #127 → `3936f1e` | `TEST-NFR11-01` (`e2e/nfr11-viewport.spec.ts`): all 12 student and supervisor screens at 375 px and 1280 px with 80-character unbroken titles, no horizontal overflow | `v1.0.0` | Fixed, release pending |

"Fixed, release pending" becomes Resolved when `v1.0.0` is released and the same tests pass on the release commit (#120).

## 4. Open items

**At the final release preparation (#119, 2026-12-03):** no accepted defect is open on `sprint-3`. Every finding in §3 is
Resolved, Not a defect, or Fixed, release pending (#130, test-only), and TD-01..TD-03 (§3.1) are fixed on `sprint-3`. The team's own cross-feature check on
`2411b8e` (401/403/404 on every endpoint added after Sprint 1, CHG-03 and BR-13, F-06 and F-10..F-13 rules, concurrent
team changes and unusual input; 84 checks on a throwaway database) found no defect. Still open:

- **Independent re-test on `v1.0.0` (done 2026-12-09/10, #118):** the partner team ran UAT-01..UAT-14 (`docs/labs/lab-06/uat-plan.md`
  v0.5) on `cpms-00012-f25`: Harit Chaiyanukit UAT-01..07 and Jirawat Rachatapramet UAT-08..14, all 14 PASS; one Minor finding (#133,
  §3); decision **Accepted with documented minor limitations** (#118 comments 7552867248, 7567522717). #133 is fixed for `v1.0.1`;
  the partner re-test of the UAT-12 board step on `v1.0.1` is still open.
- **Rare E2E fetch failure:** "Failed to fetch" / "Cannot reach the server" was seen once in 69 runs of TEST-13-15 (on
  `c553148`) and once in about 70 runs of TEST-E2E-03 (#117), and in neither case again in 60+ further runs. No server or proxy
  error was logged; TEST-E2E-03 now logs failed requests. A third case on 2026-12-03 (`d373b66`, PR #132): TEST-11-08 timed out on a
  blank `/login` page from the local Vite dev server, not reproduced in the next 3 runs. The TA advised (2026-12-03) to release as
  planned and record it as a known limitation of the local test environment; when it recurs the run is repeated and both results are
  reported. The deployed application serves the built bundle and is not affected.

**At `v0.3.0` (2026-12-02):** no accepted defect is open on `v0.3.0` (`72b589a`). Every finding in §3 is Resolved or
Not a defect. Two checks remain limited, as stated in §3: the `v0.3.0` defect re-tests are the team's own checks
(independent re-tests planned on the final release), and the DB-failure part of #92 is covered by automated
tests only. Remaining Sprint 3 work and known limitations are listed in `docs/sprints/sprint-3/README.md`.
