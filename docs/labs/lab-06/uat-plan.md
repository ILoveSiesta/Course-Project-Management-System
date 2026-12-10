# Lab 6: Sprint 1 UAT Plan and Handoff (Product Team: CPMS)

| Version | Date | Author(s) | Change |
|---|---|---|---|
| 0.1 | 2026-11-17 | ILoveSiesta | UAT cases UAT-01 to UAT-07 and handoff for the Sprint 1 release (#49) |
| 0.2 | 2026-11-18 | ILoveSiesta | PR #51 review: note on existing milestones (§1.5), DevTools paste note (§2.1, UAT-07), note on long unbroken titles (§1.3); UAT Team row removed from §1.1 (UAT Team identities are recorded in the Lab 6 PDF) |
| 0.3 | 2026-11-19 | phet526 | Address #52: make UAT-06 independent with its own fresh milestone (`UAT-<team>-UAT06-<run>`) and state the 3-version limit (`BR-07`) in preconditions (§1.5, UAT-06) |
| 0.4 | 2026-11-20 | ILoveSiesta | #56: retest release `v0.1.2` (footer `CPMS v0.1.2`) added to §1.2 for the #54 retest; §1.3 note updated (#54 fixed in PR #55); UAT-04 step 3 expected result now states that the title wraps inside its card |
| 0.5 | 2026-12-03 | ILoveSiesta | #119, final release `v1.0.0` (Final delivery §3.4: reuse the Lab 6 cases and re-test the affected journeys): §1.2 final release; §1.3 final scope; §1.4–§1.6 data rules for the final release; UAT-01 and UAT-05 team lists allow teams created during testing; new cases UAT-08 to UAT-14 for the journeys added or changed after Lab 6 (F-05 to F-13, CHG-03); run order for UAT-13; §3 coverage of the Sprint 2–3 acceptance criteria. Dry run of UAT-01 to UAT-14 on the release-preparation code |
| 0.6 | 2026-12-10 | ILoveSiesta | #135: re-test release `v1.0.1` in §1.2 for the partner finding #133 (UAT-12, supervisor progress board); §3.1 no longer calls AC-01-10 a known limitation (TEST-01-14 since `v0.2.0`, as noted in the `v1.0.0` handoff) |

This document is given to the independent UAT Team. It must be possible to run every case from this
document alone. Lab 6 handout §3.1 (Part A) asks for executable cases with stable IDs, Sprint 1
requirement/AC references, roles, preconditions, synthetic inputs, numbered actions and specific
expected results, plus a safe handoff.

From v0.5 the same document is the handoff for the independent re-test of the **final release `v1.0.0`**
(Final delivery §3.4: "Reuse the independent UAT cases from Lab 6 where relevant, then re-test affected
journeys"). UAT-01 to UAT-07 are the Lab 6 cases; UAT-08 to UAT-14 cover what was added or changed after Lab 6.

## 1. Handoff

### 1.1 Product and teams

| Item | Value |
|---|---|
| Product | Course Project Management System (CPMS), theme 6: teams submit milestone work, supervisors give feedback |
| Product Team | ILoveSiesta, phet526 (GitHub) |
| Repository | https://github.com/ILoveSiesta/Course-Project-Management-System |
| Deployed URL | https://cpms-6pjdhtz32a-as.a.run.app |

### 1.2 Release under test

| Item | Value |
|---|---|
| Sprint 1 baseline release | tag `v0.1.0`, commit `25211ac` (Deliverable 1) |
| Tested version | `main` @ `38dc25c` (Lab 5 release 3, PR #47): Sprint 1 behaviour plus Lab 5 packaging/deployment changes only; no Sprint 2 or 3 feature |
| Deployed revision | Cloud Run `cpms-00007-k5d`, deployed by GitHub Actions run 43726097082 |
| How to check the version on screen | Footer of every page shows `CPMS v0.1.1` |
| Contract that defines expected behaviour | `docs/sprints/sprint-1/` F-01 to F-04 contracts at `v0.1.0` (AC IDs below) |

The Product Team will **not** deploy anything during your test sessions. If a change must be deployed
(for example a defect fix), we will tell you first and give you the new commit and Cloud Run revision.
Results and acceptance apply only to the version you recorded.

**Retest release (Lab 6 Part D).** This release is for retesting the accepted defect #54 and re-running the affected cases:

| Item | Value |
|---|---|
| Release | tag `v0.1.2`, released from `sprint-1` to `main` |
| Changes compared with `38dc25c` | Fix for #54: long unbroken text wraps inside its card (PR #55, CSS only); footer label `CPMS v0.1.2` (#56); UAT plan and findings documents. No Sprint 2 or 3 feature, and no change to API, database or business rules |
| How to check the version on screen | Footer of every page shows `CPMS v0.1.2` |
| Commit and deployed revision | Sent to you before the deployment, and recorded with your retest results |
| Cases to retest | UAT-04 (step 3 is the #54 reproduction) and UAT-06 (v0.3 steps, see #52) |

**Final release (Final delivery).** The independent re-test of the complete product:

| Item | Value |
|---|---|
| Release | tag `v1.0.0`, released from `sprint-3` to `main` |
| Changes compared with `v0.1.2` | Sprint 2 (`v0.2.0`): F-05 to F-09 and the Lab 7 change CHG-03 (late submissions only up to 7 days after the deadline); Sprint 3 (`v0.3.0`, `v1.0.0`): F-13 team management, F-10 progress board, F-11 summary report, F-12 submission filter, and the defect fixes in `docs/change-register.md` |
| How to check the version on screen | Footer of every page shows `CPMS v1.0.0` |
| Commit and deployed revision | Sent to you before the session, and recorded with your results |
| Contract that defines expected behaviour | The contracts in `docs/sprints/sprint-1/`, `sprint-2/` and `sprint-3/` at tag `v1.0.0` (AC IDs in each case) |
| Cases to run | UAT-01 to UAT-14 (§2). UAT-13 changes team membership: run it **last**, when no other case is running |

**Re-test release for #133 (`v1.0.1`).** The partner team ran UAT-01 to UAT-14 on `v1.0.0` (`cpms-00012-f25`, 9–10 Dec 2026; Accepted with documented minor limitations) and reported one Minor finding, #133. This release is for re-testing it:

| Item | Value |
|---|---|
| Release | tag `v1.0.1`, released from `sprint-3` to `main` |
| Changes compared with `v1.0.0` | Fix for #133 (PR #134): on `/supervisor/board` the table scrolls inside its card without drawing anything to the left of the sticky `Team` column; a divider marks that column; long milestone titles show at most 3 lines (full title on hover and on the milestone page); a team without milestones shows "No milestones yet" under its name and "—" in every column. Footer `CPMS v1.0.1`. No API, data or rule change |
| How to check the version on screen | Footer of every page shows `CPMS v1.0.1` |
| Commit and deployed revision | Sent to you before the deployment, and recorded with your re-test result |
| Case to re-test | UAT-12 step 5 with the #133 reproduction: as SV1 open **Progress board**, scroll the table sideways and check the three points of #133 (nothing drawn left of the `Team` column, header rows not stretched by long titles, teams without milestones labelled). Optionally re-run any other case; the rest of the product is unchanged |

### 1.3 Accepted-for-test scope

Lab 6 (`v0.1.1`, `v0.1.2`): Sprint 1 only.

| Feature | What is in scope |
|---|---|
| F-01 Authentication | Log in, wrong password rejected, log out, role home page (`/student` or `/supervisor`) |
| F-02 Teams and milestones | Student sees own team, members, supervisors and milestones; supervisor sees only assigned teams and creates a milestone (title, description, future deadline) |
| F-03 Submissions | Student submits title/description/link for a milestone of own team; resubmission creates version 2 and 3; maximum 3 versions; late submissions are accepted and marked `Late (+N d)` |
| F-04 Feedback | Supervisor adds feedback to a specific version; student sees it; feedback stays on its version |

**Not in scope (do not report as Sprint 1 defects; you may still note them as enhancement suggestions):**
editing or deleting milestones, submissions or feedback; grades/scores; progress board and reports;
team management by supervisors; self-registration and password reset; mobile layout. These are planned
for Sprints 2 and 3.

Final release (`v1.0.0`): the Sprint 1 scope above plus the features below.

| Feature | What is in scope | Case |
|---|---|---|
| F-03 change CHG-03 (Lab 7) | Late submissions accepted for at most 7 days after the deadline; later ones refused | UAT-03, UAT-14 |
| F-05 Milestone editing | Edit title/description; the deadline can only be extended | UAT-08 |
| F-06 Milestone for several teams | One action creates the milestone for several assigned teams | UAT-09 |
| F-07 Revision history | All versions of a team's milestone with their feedback | UAT-10 |
| F-08 Grades | Grade per milestone on a version; hidden from students until released; locked after release | UAT-11 |
| F-09 Status | Not submitted, Overdue, Submitted, Submitted late, Reviewed on the milestone lists | UAT-10, UAT-12, UAT-14 |
| F-10 Progress board | Student: own team by status; supervisor: teams × milestones | UAT-12 |
| F-11 Summary report | Supervisor: counts per team by status, late submissions, average released grade | UAT-12 |
| F-12 Submission filter | Supervisor: submissions filtered by team, milestone and status | UAT-12 |
| F-13 Team management | Supervisor creates a team and adds/removes students; one team per student | UAT-13 |

Still not in scope on `v1.0.0`: deleting milestones, submissions, feedback or teams; editing feedback; self-registration and
password reset.

> **Note from the Product Team dry run:** a very long title with no spaces (for example the 120-character
> title in UAT-04) is stored and shown in full, but the text runs past the right edge of its card.
> This happens on the tested release `38dc25c`. The UAT Team reported it as #54, and it is fixed in the retest release `v0.1.2` (PR #55).

### 1.4 Accounts

All accounts are synthetic seed data. **Passwords are sent to you privately, never in this document.**
All accounts use the same password.

| Label | Email (login) | Role | Team / scope |
|---|---|---|---|
| S1 | `student1@cpms.test` (Student One) | Student | Team Alpha |
| S2 | `student2@cpms.test` (Student Two) | Student | Team Alpha |
| S3 | `student3@cpms.test` (Student Three) | Student | Team Beta |
| SV1 | `supervisor1@cpms.test` (Supervisor One) | Supervisor | Team Alpha and Team Beta |
| SV2 | `supervisor2@cpms.test` (Supervisor Two) | Supervisor | Team Beta and Team Gamma (**not** Team Alpha) |

On the deployed final release, supervisors may also have teams created during our own checks (for example
`PD-v0.3.0 Team`, which has Student Four) or by earlier UAT-13 runs. Do not change the members of any team except as
UAT-13 says.

### 1.5 Test environment and data rules

- Use a desktop browser (Chrome or Edge, latest). Use a normal window for one account and a private
  (incognito) window for a second account at the same time. Each window keeps its own session.
- Times are shown in Thailand time with `(ICT)`. The deadline field uses your computer's time zone; set
  your computer to Asia/Bangkok (UTC+7) so the values in this document match the screen.
- The service scales to zero when idle. The first page load after a pause can take up to about 20
  seconds; this is not a defect. If a page has not loaded after 60 seconds, record the case as BLOCKED.
- **Data setup:** the seed has teams and accounts but no milestones. Each case creates its own milestone.
  Team Alpha on this deployment already has milestones from our earlier tests (for example
  `Lab 5 Cloud Test` and `UAT-DRY-...`); ignore them and use only the milestones you create.
  Name every milestone `UAT-<your team>-<case ID>-<run>` (for example `UAT-T07-UAT02-1`) so cases do not
  share data and can be run again.
- **All cases are independent** and can run in any order. Each case that submits work creates its own fresh
  milestone (`UAT-<your team>-<case ID>-<run>`) so repeated runs or retests never hit the 3-version limit
  (BR-07). (UAT-05 only reads an existing Team Alpha milestone with at least one submission and one feedback
  entry, such as one created in UAT-01.)
- **Final release (`v1.0.0`):** UAT-08 to UAT-12 also create their own milestones with the same naming rule. Every case
  except UAT-13 can run in any order; **UAT-13 runs last, alone, and restores Team Alpha** (it needs a Team Alpha
  milestone with a version by Student Two, for example from UAT-06). UAT-14 only reads the existing milestone
  `[TEST] Lab7 Closed Window Check (>7d)`; do not edit that milestone. A released grade cannot be changed: run UAT-11 on
  a new milestone each time. The summary report and progress board include earlier test data, so UAT-12 checks
  changes in the counts, not fixed numbers.
- **Reset/cleanup:** there is no delete operation for milestones, submissions or feedback, so data cannot and need not be removed. Never reuse
  a milestone from an earlier run: a milestone accepts at most 3 versions. To repeat a case, create a new
  milestone with the next run number. Data on this deployment survives restarts and redeployments.
- Use only synthetic text and links (for example `https://example.com/...`). Do not enter real personal data.
- Do not put passwords or tokens in screenshots. Copying a token in UAT-05 and UAT-07 is optional; if you
  do, keep it out of screenshots and reports.

### 1.6 Recording results and reporting findings

For every run, record: case ID, tester name and team, date and time (ICT), tested version (footer text and
the deployed revision: `cpms-00007-k5d` for Lab 6; for the final release the revision we send you), the inputs you used, the **actual result in your own words**, and
PASS / FAIL / BLOCKED (with the reason if BLOCKED). Take at least one screenshot per case and give it an
evidence ID.

Report each failure as a GitHub Issue in our repository with the label `lab6` (final release: `sprint-3`) and title
`[UAT] <case ID>: <short summary>`, or, if you cannot open issues there, send the same fields through the
agreed chat and we will open the Issue and link it. Fields: reporter, tested version, linked case/AC,
preconditions/data, reproduction steps, expected result, actual result, severity, evidence.

Severity (by user impact):

| Severity | Meaning |
|---|---|
| Critical | Security or data problem: a user sees or changes another team's data, or a role does something it must not; or data is lost; or a main journey cannot be completed at all |
| Major | A Sprint 1 rule or main journey step gives a wrong result and there is no reasonable workaround |
| Minor | Wrong or unclear message, display or formatting problem; the user can still finish the task correctly |

## 2. Cases

| ID | Category (handout §3.1) | Title |
|---|---|---|
| UAT-01 | Normal domain journey | Milestone → submission → feedback → student reads feedback |
| UAT-02 | Business rule | At most 3 versions per milestone |
| UAT-03 | Boundary (deadline) | Past deadline rejected; work after the deadline is accepted as late |
| UAT-04 | Boundary (validation) | Field limits and link format |
| UAT-05 | Forbidden role / ownership | Other team's student and unassigned supervisor cannot see or change Team Alpha data |
| UAT-06 | State / history / persistence | Feedback stays on its version; data persists after logout and login |
| UAT-07 | Authentication | Wrong password, logout and session end |
| UAT-08 | Business rule (final release) | Edit a milestone; the deadline can only be extended |
| UAT-09 | Normal journey / access (final release) | One milestone for several teams |
| UAT-10 | State / history (final release) | Status, revision history and feedback |
| UAT-11 | Business rule / state (final release) | Grades hidden until released, then locked |
| UAT-12 | Normal journey / access (final release) | Progress board, summary report and submission filters |
| UAT-13 | Business rule / persistence (final release) | Team management and membership changes (run last) |
| UAT-14 | Boundary (final release, Lab 7 change) | Late submissions only up to 7 days after the deadline |

### UAT-01 Normal journey: milestone, submission, feedback

- **References:** FR-01, FR-04, FR-05, FR-06, FR-08, FR-09, FR-12, FR-13, FR-16, FR-17; AC-01-11, AC-02-05, AC-02-11, AC-02-12, AC-03-01, AC-03-12, AC-03-13, AC-04-01, AC-04-10, AC-04-11
- **Purpose:** a supervisor creates work, a student submits it and receives feedback, using the real UI and database.
- **Roles/accounts:** SV1 (normal window), S1 (private window)
- **Preconditions:** none. Pick a deadline at least one day in the future.
- **Inputs:**
  - Milestone title `UAT-<team>-UAT01-<run>`, description `Sprint 1 UAT normal journey`, deadline tomorrow 23:59
  - Submission title `Draft report`, description `First version`, link `https://example.com/uat01-v1`
  - Feedback `Good start. Add the test plan.`

| Step | Action | Expected result |
|---|---|---|
| 1 | Open the URL, log in as SV1 | Supervisor Dashboard, "Welcome, Supervisor One!", cards **Team Alpha** and **Team Beta**, no **Team Gamma** (on the final release, teams created during testing may also be listed; see §1.4) |
| 2 | Click **Open team** on Team Alpha | Team Alpha page: supervisors "Supervisor One", members Student One and Student Two with emails, a **Milestones** list and a **New milestone** form |
| 3 | Enter the milestone inputs and click **Create milestone** | The form clears and the new milestone appears in the list with "Due: <date>, 23:59 (ICT)" |
| 4 | In the private window, log in as S1 | Student Dashboard, "Welcome, Student One!", card Team Alpha with the same members and supervisor; the new milestone is listed with the same deadline |
| 5 | Click the milestone title | Milestone page with title, due date and description; **Submissions** shows "No submissions yet."; a **Submit work** form |
| 6 | Enter the submission inputs and click **Submit work** | "Version 1: Draft report" appears with badge **On time**, "Submitted by: Student One at <time> (ICT)", the link, and "No feedback yet." under Feedback; the form heading becomes **Resubmit work** |
| 7 | In the SV1 window, open the milestone from the Team Alpha list | Supervisor milestone page shows Version 1 with submitter Student One, link and **On time**; a "Feedback for version 1" box and **Add feedback** button; no submission form |
| 8 | Enter the feedback and click **Add feedback** | The comment appears under version 1 with "by Supervisor One on <time> (ICT)" |
| 9 | In the S1 window, reload the page | The feedback text, "by Supervisor One" and its ICT time are shown under version 1; there is no feedback form for the student |

### UAT-02 Business rule: at most 3 versions

- **References:** BR-06, BR-07, FR-13, FR-14, NFR-12; AC-03-02, AC-03-03, AC-03-05, AC-03-12
- **Purpose:** versions are numbered 1, 2, 3, earlier versions are kept, and a 4th version is refused by the server.
- **Roles/accounts:** SV1, S1 and S2 (two different students of Team Alpha)
- **Preconditions:** SV1 has created milestone `UAT-<team>-UAT02-<run>` for Team Alpha with a deadline tomorrow.
- **Inputs:** titles `V1`, `V2`, `V3`, `V4`; links `https://example.com/uat02-v1` … `-v4`; description empty

| Step | Action | Expected result |
|---|---|---|
| 1 | As S1, open the milestone, submit `V1` with its link | "Version 1: V1" is listed |
| 2 | Submit `V2` with its link | "Version 2: V2" is listed below version 1; version 1 still shows title `V1` and its link (unchanged) |
| 3 | In the private window, log in as **S2** and open the same milestone | Versions 1 and 2 are listed (submitted by Student One); the **Resubmit work** form is shown |
| 4 | As S1 (normal window), submit `V3` | "Version 3: V3" is listed; the form is replaced by "Maximum of 3 versions reached for this milestone." |
| 5 | As S2 (private window, **do not reload**), enter `V4` with its link and click **Submit work** | The server refuses it: the message "Maximum of 3 versions reached for this milestone" appears above the form; no version 4 is added |
| 6 | As S2, reload the page | Exactly versions 1, 2 and 3 are listed, in that order; the form is replaced by the maximum-reached message |

### UAT-03 Boundary: deadline in the past and late submission

- **References:** BR-04, BR-05, D-01, FR-08, FR-12; AC-02-08 (deadline), AC-03-04, AC-03-12
- **Purpose:** a milestone cannot be created with a past deadline; work submitted after the deadline is accepted and marked late with whole days rounded up.
- **Roles/accounts:** SV1, S1
- **Preconditions:** none. You need about 5 minutes for this case.
- **Inputs:** milestone title `UAT-<team>-UAT03-<run>`; deadline A = yesterday 10:00; deadline B = current time + 3 minutes; submission title `Late work`, link `https://example.com/uat03`

| Step | Action | Expected result |
|---|---|---|
| 1 | As SV1 on Team Alpha, enter the title and deadline A, click **Create milestone** | "Deadline must be in the future" under Deadline; the milestone is **not** added to the list |
| 2 | Reload the Team Alpha page | Still no milestone with this title (nothing was stored) |
| 3 | Enter the same title with deadline B, click **Create milestone** | The milestone is created and listed with deadline B in ICT |
| 4 | Wait until deadline B has passed (check your clock; wait one more minute) | – |
| 5 | As S1, open the milestone and submit `Late work` with its link | The submission is accepted: "Version 1: Late work" with badge **Late (+1 d)** (any time up to 24 hours late counts as 1 day) |
| 6 | As SV1, open the milestone | Version 1 shows the same **Late (+1 d)** badge |

### UAT-04 Boundary: field limits and link format

- **References:** BR-04, BR-08, FR-08, FR-12, NFR-12; AC-02-08 (title/blank), AC-02-12, AC-03-09, AC-03-12
- **Purpose:** invalid input is refused with a message under the field and nothing is stored; the exact limit is accepted.
- **Roles/accounts:** SV1, S1
- **Preconditions:** none.
- **Inputs:**
  - T121 = 121 characters: the 120-character text below followed by `X`
  - T120 = exactly 120 characters: `UAT04-` followed by 114 letters `a` (generate it, for example in the browser console: `'UAT04-' + 'a'.repeat(114)`)
  - Link values: `not-a-link`, `ftp://example.com/file`, `https://example.com/uat04`

| Step | Action | Expected result |
|---|---|---|
| 1 | As SV1 on Team Alpha, leave all fields empty and click **Create milestone** | "Required" under Title and under Deadline; nothing is added |
| 2 | Enter title T121 and a deadline tomorrow; click **Create milestone** | "Too long (max 120 characters)" under Title; nothing is added |
| 3 | Change the title to T120 (same deadline); click **Create milestone** | The milestone is created and listed with the full 120-character title. On `v0.1.2` the title wraps onto more lines inside the Milestones card, and the page has no horizontal scrollbar (#54) |
| 4 | As S1, open that milestone; enter title `Link test`, link `not-a-link`; click **Submit work** | "Link must be an http or https URL" under Link; "No submissions yet." remains |
| 5 | Change the link to `ftp://example.com/file`; click **Submit work** | The same link message; still no submission |
| 6 | Clear the title (link `https://example.com/uat04`); click **Submit work** | "Required" under Submission title; still no submission |
| 7 | Enter title `Link test` with link `https://example.com/uat04`; click **Submit work** | "Version 1: Link test" is stored and shown with the link |

### UAT-05 Forbidden role and ownership

- **References:** BR-01, BR-02, BR-03, NFR-03; AC-01-07, AC-02-03, AC-02-07, AC-03-07, AC-04-03, AC-04-04, AC-04-11
- **Purpose:** a student of another team and a supervisor not assigned to Team Alpha cannot see Team Alpha's milestone or submission, and a student cannot create milestones or feedback; the backend refuses, not only the UI.
- **Roles/accounts:** SV1, S1, S3, SV2
- **Preconditions:** a Team Alpha milestone with one submission and one feedback entry, for example from UAT-01. Write down from the address bar: the Team Alpha ID (`/supervisor/teams/<teamId>`, as SV1) and the milestone ID (`/student/milestones/<milestoneId>`, as S1).

| Step | Action | Expected result |
|---|---|---|
| 1 | Log in as **S3** (Team Beta). Look at the dashboard | Only Team Beta and its milestones; nothing from Team Alpha |
| 2 | As S3, type the address `/student/milestones/<milestoneId>` | "Milestone not found or not allowed"; no title, submission, link or feedback of Team Alpha is shown |
| 3 | As S3, type the address `/supervisor` | You are sent back to the Student Dashboard (no supervisor page) |
| 4 | Log out; log in as **SV2**. Look at the dashboard | Cards Team Beta and Team Gamma; **no** Team Alpha |
| 5 | As SV2, type `/supervisor/teams/<teamId>` | "Team not found or not allowed"; no members, milestones or **New milestone** form |
| 6 | As SV2, type `/supervisor/milestones/<milestoneId>` | "Milestone not found or not allowed"; no submission or feedback form |
| 7 | Log out; log in as **S1**, open the milestone | The student sees the submission and the feedback but **no** "Add feedback" form, and the Team Alpha dashboard has **no** "New milestone" form |
| 8 | Backend check (optional but recommended). As S1, open the browser developer tools (F12) → Console and run the two commands in §2.1 with your IDs | Both print status **403** and `FORBIDDEN`; nothing is created |
| 9 | As SV1, open the Team Alpha page and the milestone again | No new milestone and no new feedback appeared from steps 2–8 (protected state unchanged) |

#### 2.1 Console commands for UAT-05 step 8

Chrome and Edge block pasting into the Console the first time: type `allow pasting` and press Enter, then
paste again. Replace `<teamId>` and `<submissionId>`. The submission ID is not shown on screen; use `1` if you do not
know it: a student is refused with 403 before the server looks up the submission.

```js
const t = sessionStorage.getItem('cpms_token');
const call = (url, body) => fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(async r => console.log(url, r.status, await r.text()));
call('/api/teams/<teamId>/milestones', { title: 'UAT05 student attempt', deadline: '2030-01-01T00:00:00Z' });
call('/api/submissions/<submissionId>/feedback', { comment: 'UAT05 student attempt' });
```

### UAT-06 State, history and persistence

- **References:** BR-06, BR-07, BR-09, FR-03, FR-13, FR-14, FR-16, FR-17; AC-01-06, AC-03-02, AC-03-05, AC-04-02, AC-04-06, AC-04-07
- **Purpose:** feedback stays attached to the version it was written for after a new version is submitted, versions are kept in order, and everything is still there after logging out and in again.
- **Roles/accounts:** S1, S2, SV1
- **Preconditions:** none (independent of UAT-01). **3-version limit (BR-07):** each milestone accepts at most 3 versions and Sprint 1 has no delete operation. Always create a fresh milestone `UAT-<team>-UAT06-<run>` for every run or retest (never reuse a milestone from an earlier run: a milestone with 2 versions breaks the V1/V2 sequence, and one that already has 3 versions blocks step 3 with `"Maximum of 3 versions reached for this milestone."`).
- **Inputs:**
  - Milestone title `UAT-<team>-UAT06-<run>`, description `Sprint 1 UAT history and persistence`, deadline tomorrow 23:59
  - Version 1: submission title `Draft report`, description `First version`, link `https://example.com/uat06-v1`; first feedback `Good start. Add the test plan.`
  - Version 2: submission title `Revised report`, link `https://example.com/uat06-v2`; second feedback `Version 1 reviewed again.`

| Step | Action | Expected result |
|---|---|---|
| 1 | As SV1 on Team Alpha, create milestone `UAT-<team>-UAT06-<run>` (description `Sprint 1 UAT history and persistence`, deadline tomorrow 23:59). As **S1**, open it and submit Version 1 (`Draft report`, description `First version`, link `https://example.com/uat06-v1`) | "Version 1: Draft report" (`Submitted by: Student One`) is listed with badge **On time**, description `First version`, and "No feedback yet." under Feedback |
| 2 | As SV1, open `UAT-<team>-UAT06-<run>` and add the first feedback (`Good start. Add the test plan.`) to **version 1** | The comment appears under version 1 with "by Supervisor One on <time> (ICT)" |
| 3 | As **S2**, open `UAT-<team>-UAT06-<run>` and submit `Revised report` (`https://example.com/uat06-v2`) | "Version 2: Revised report", "Submitted by: Student Two"; version 1 is still listed above it with its original title and link |
| 4 | Look at the Feedback part of both versions | Version 1 still has "Good start. Add the test plan." by Supervisor One; version 2 shows "No feedback yet." |
| 5 | As SV1, open the milestone and add the second feedback (`Version 1 reviewed again.`) to **version 1** | Version 1 lists both comments, oldest first; version 2 still has none |
| 6 | SV1 and S2: click **Log out** | Both windows return to the Sign In page |
| 7 | Close the browser completely, open it again, log in as S1 and open `UAT-<team>-UAT06-<run>` | Version 1 (Draft report, Student One) and version 2 (Revised report, Student Two) in this order; version 1 has both feedback entries with author and ICT time; version 2 has none |

### UAT-07 Authentication: wrong password, logout and session end

- **References:** FR-01, FR-02, FR-03, FR-04, NFR-02, NFR-04; AC-01-02, AC-01-06, AC-01-11
- **Purpose:** wrong credentials are refused without revealing which part was wrong; logout ends the session in the UI and on the server.
- **Roles/accounts:** S1
- **Preconditions:** logged out.
- **Inputs:** email `student1@cpms.test` with password `wrong-password-123`; email `nobody@cpms.test` with any password; then the real S1 password

| Step | Action | Expected result |
|---|---|---|
| 1 | On Sign In, enter S1's email and `wrong-password-123`, click **Log in** | Message "Invalid email or password"; you stay on Sign In |
| 2 | Enter `nobody@cpms.test` and any password | The same message "Invalid email or password" (it does not say whether the email exists) |
| 3 | Type the address `/student` without logging in | You are sent to the Sign In page |
| 4 | Log in with the real S1 password | Student Dashboard at `/student`, header shows "Student One", badge **Student** and **Log out** |
| 5 | Optional server check: open the developer tools (F12) → Console (if pasting is blocked, type `allow pasting` first) and run `window.oldToken = sessionStorage.getItem('cpms_token')` | – |
| 6 | Click **Log out** | Sign In page |
| 7 | Press the browser Back button, or type `/student` | You stay on (or return to) the Sign In page; no team data is shown |
| 8 | Optional server check: in the Console (same tab) run `fetch('/api/auth/me', { headers: { Authorization: 'Bearer ' + window.oldToken } }).then(async r => console.log(r.status, await r.text()))` | Status **401** and `UNAUTHENTICATED`: the old token was revoked by logout |

### UAT-08 Edit a milestone; the deadline can only be extended

- **References:** FR-10, BR-13, NFR-12; AC-05-02, AC-05-03, AC-05-08, AC-05-09
- **Purpose:** a supervisor can correct a milestone and give more time, but cannot move a deadline earlier; the change is stored and the student sees it.
- **Roles/accounts:** SV1, S1
- **Preconditions:** none.
- **Inputs:** milestone title `UAT-<team>-UAT08-<run>`, deadline D1 = 7 days from now at 23:59; new title `UAT-<team>-UAT08-<run> (edited)`; earlier deadline D0 = 5 days from now at 23:59; later deadline D2 = 10 days from now at 23:59

| Step | Action | Expected result |
|---|---|---|
| 1 | As SV1 on Team Alpha, create the milestone with deadline D1, then click its title | Supervisor milestone page: "Due: <D1>, 23:59 (ICT)" and an **Edit milestone** button |
| 2 | Click **Edit milestone**, change the deadline to D0, click **Save changes** | The form stays open with "The deadline can only be extended, not moved earlier"; the page still shows "Due: <D1>" |
| 3 | Change the title to the new title and the deadline to D2, click **Save changes** | The form closes; the page shows the new title and "Due: <D2>, 23:59 (ICT)" |
| 4 | Reload the page | The new title and D2 are still shown (stored) |
| 5 | As S1, open the Student Dashboard | The milestone is listed with the new title and D2 |

### UAT-09 One milestone for several teams

- **References:** FR-11, BR-02, BR-04; AC-06-01, AC-06-02, AC-06-07
- **Purpose:** a supervisor creates the same milestone for two assigned teams in one action; each team gets its own milestone and sees only its own work.
- **Roles/accounts:** SV1, S1 (Team Alpha), S3 (Team Beta), SV2
- **Preconditions:** none.
- **Inputs:** milestone title `UAT-<team>-UAT09-<run>`, deadline tomorrow 23:59; submission title `Alpha work`, link `https://example.com/uat09`

| Step | Action | Expected result |
|---|---|---|
| 1 | As SV1 on Team Alpha, enter the title and deadline, tick **Team Beta** under **Teams**, click **Create milestone** | "Milestone created for 2 teams: Team Alpha, Team Beta"; the milestone is in the Team Alpha list |
| 2 | Open Team Beta (**← My teams** → Team Beta) | The same title and deadline are in the Team Beta list |
| 3 | As S1, open the milestone and submit `Alpha work` with its link | "Version 1: Alpha work" is listed |
| 4 | As S3, open the milestone with the same title on the Student Dashboard | "No submissions yet." (Team Alpha's version is not shown) |
| 5 | As SV2 (Team Beta and Team Gamma), open Team Beta | The milestone is listed for Team Beta; SV2 has no Team Alpha card, so the Team Alpha copy is not reachable |

### UAT-10 Status, revision history and feedback

- **References:** FR-15, FR-20, BR-09, BR-12; AC-07-01, AC-07-06, AC-09-01, AC-09-02, AC-09-03, AC-09-07
- **Purpose:** the derived status follows the work (Not submitted → Submitted → Reviewed) and the revision history shows every version with its feedback.
- **Roles/accounts:** SV1, S1
- **Preconditions:** none.
- **Inputs:** milestone title `UAT-<team>-UAT10-<run>`, deadline tomorrow 23:59; versions `First draft` (`https://example.com/uat10-v1`) and `Second draft` (`https://example.com/uat10-v2`); feedback `Version 2 looks complete.`

| Step | Action | Expected result |
|---|---|---|
| 1 | As SV1 on Team Alpha, create the milestone | The milestone is listed with status **Not submitted** |
| 2 | As S1, look at the milestone on the Student Dashboard | Status **Not submitted** |
| 3 | Open it and submit `First draft`, then `Second draft` | Versions 1 and 2 are listed, both **On time** |
| 4 | Click **View revision history** | "Total versions: 2 / 3"; Version 2 is first and marked **Latest**; click **Oldest first**: Version 1 is first |
| 5 | Go back to the Student Dashboard | The milestone shows **Submitted** |
| 6 | As SV1, open the milestone and add the feedback to **version 2** | The comment appears under version 2 |
| 7 | As S1, reload the Student Dashboard, then open the revision history again | Dashboard status **Reviewed**; in the history, version 2 shows the feedback and version 1 shows none |

### UAT-11 Grades are hidden until released, then locked

- **References:** FR-18, FR-19, BR-11, NFR-12; AC-08-05, AC-08-07, AC-08-08, AC-08-09, AC-08-03
- **Purpose:** a supervisor records a grade on a version; the team sees it only after release; after release it cannot be changed.
- **Roles/accounts:** SV1, S1
- **Preconditions:** none. Use a new milestone for every run (a released grade cannot be changed).
- **Inputs:** milestone title `UAT-<team>-UAT11-<run>`, deadline tomorrow 23:59; submission `Graded work` (`https://example.com/uat11`); scores `101` and `85`

| Step | Action | Expected result |
|---|---|---|
| 1 | As SV1 on Team Alpha, create the milestone. As S1, open it and submit `Graded work` | "Version 1: Graded work"; the **Grade** card shows "Grade not released" |
| 2 | As SV1, open the milestone. In the **Grade** card enter Score `101`, click **Save grade** | "Enter a whole number from 0 to 100" under Score; nothing is saved |
| 3 | Enter Score `85` (graded version 1), click **Save grade** | "85 / 100 (graded on Version 1)" and **Not released** |
| 4 | As S1, reload the milestone page | The Grade card still shows "Grade not released"; `85` is not shown anywhere |
| 5 | As SV1, click **Release grade** | "Released: <time> (ICT)"; the **Score** field and **Save grade** button are gone |
| 6 | Reload the SV1 page | Still released, no Score field (the grade is locked) |
| 7 | As S1, reload the milestone page | "85 / 100 (graded on Version 1)" is shown |

### UAT-12 Progress board, summary report and submission filters

- **References:** FR-21, FR-22, FR-23, NFR-03; AC-10-01, AC-10-02, AC-10-04, AC-10-06, AC-11-01, AC-11-05, AC-12-01, AC-12-02, AC-12-06, AC-12-07
- **Purpose:** the supervisor views (board, report, submissions list) show the same status as the milestone pages, only for the supervisor's teams; a student only has the own-team board.
- **Roles/accounts:** SV1, S1, SV2
- **Preconditions:** none. The counts on this deployment include earlier test data, so this case checks **changes** in the counts, not fixed numbers.
- **Inputs:** milestone title `UAT-<team>-UAT12-<run>`, deadline tomorrow 23:59; submission `Board work` (`https://example.com/uat12`)

| Step | Action | Expected result |
|---|---|---|
| 1 | As SV1, open **Summary report** from the dashboard. Write down the Team Alpha row: Milestones, Not submitted, Submitted | A table with one row per team of SV1 and a **Totals** row; Team Gamma is not listed |
| 2 | On Team Alpha, create the milestone. Open **Summary report** again | Team Alpha: Milestones +1 and Not submitted +1 compared with step 1 |
| 3 | As S1, open the milestone and submit `Board work`. Then open **Progress board** from the Student Dashboard | Board for Team Alpha only; the milestone is in the **Submitted** group |
| 4 | As S1, type the address `/supervisor/report` | You are sent back to the Student Dashboard (no report) |
| 5 | As SV1, open **Progress board** | A table of SV1's teams × milestones; the cell of Team Alpha in the milestone's column says **Submitted**; selecting it opens the milestone page |
| 6 | As SV1, open **Summary report** | Team Alpha: Not submitted back to the step 1 value, Submitted +1 |
| 7 | As SV1, open **Submissions**; choose Team **Team Alpha**, Milestone `UAT-<team>-UAT12-<run>` | One card: `Board work`, Version 1, **Latest**, status **Submitted**, Feedback: 0; the address bar contains the chosen filters |
| 8 | Choose Status **Reviewed** | "No submissions match these filters." |
| 9 | Reload the page | The filters stay selected (Status **Reviewed**) and the same empty result is shown |
| 10 | As SV2, open **Summary report** and **Submissions** | No Team Alpha row and no Team Alpha option in the Team filter |

### UAT-13 Team management and membership changes (run last, alone)

- **References:** FR-07, BR-10, BR-14, NFR-12; AC-13-01, AC-13-02, AC-13-03, AC-13-04, AC-13-06, AC-13-07, AC-13-09, AC-13-10
- **Purpose:** a supervisor creates a team and moves a student into it; the student's earlier work keeps its submitter, and the student loses access to the old team.
- **Roles/accounts:** SV1, S2 (Student Two)
- **Preconditions:** **Run this case last and when no other case is running**: it moves S2 out of Team Alpha and back. Before you start, Team Alpha has Student One and Student Two. A Team Alpha milestone with a version submitted by Student Two is needed, for example `UAT-<team>-UAT06-<run>` (UAT-06 step 3); write down its milestone ID from the address bar.
- **Inputs:** team name `UAT-<team>-Team-<run>`; the same name in lower case

| Step | Action | Expected result |
|---|---|---|
| 1 | As SV1 on the Supervisor Dashboard, enter the team name under **Team name** and click **Create team** | A new card with the team name and "Members: None"; it stays after a reload |
| 2 | Enter the same name in lower case and click **Create team** | "A team with this name already exists"; no second card |
| 3 | Open Team Alpha and click **Remove Student Two** | "Removed Student Two from the team."; Student Two is no longer listed as a member and now appears in the **Student** list |
| 4 | Open the new team (**← My teams**). In **Student** choose Student Two, click **Add member** | Student Two is listed as a member; it stays after a reload |
| 5 | Open the noted Team Alpha milestone (`/supervisor/milestones/<id>`) | The version is still "Submitted by: Student Two" |
| 6 | Log in as S2 | The dashboard shows the new team only; no Team Alpha |
| 7 | As S2, type `/student/milestones/<id>` (the Team Alpha milestone) | "Milestone not found or not allowed"; no Team Alpha data |
| 8 | **Restore:** as SV1, open the new team, click **Remove Student Two**; open Team Alpha, choose Student Two in **Student**, click **Add member** | Team Alpha has Student One and Student Two again; the new team has no members |

### UAT-14 Late submissions only up to 7 days after the deadline (Lab 7 change)

- **References:** BR-05 rev. (CHG-03), FR-12, NFR-12; AC-03-14..AC-03-18 (F-03 contract v0.2)
- **Purpose:** after the 7-day late window the student cannot submit, in the UI and on the server, and nothing is stored. (Work up to 7 days late is accepted: UAT-03.)
- **Roles/accounts:** S1
- **Preconditions:** the Team Alpha milestone `[TEST] Lab7 Closed Window Check (>7d)` on the deployed release. Its deadline (13 Nov 2026) was set in the database with the TA's approval during Lab 7, because the application does not allow a past deadline. **Only read it; do not edit it** (an extended deadline would reopen the window).
- **Inputs:** none for the UI part; for the optional server check, title `UAT14 late attempt`, link `https://example.com/uat14`

| Step | Action | Expected result |
|---|---|---|
| 1 | As S1, open `[TEST] Lab7 Closed Window Check (>7d)` from the Student Dashboard | Status **Overdue**; the milestone page shows "Late submissions are accepted up to 7 days after the deadline." instead of the submit form; "No submissions yet." |
| 2 | Optional server check: in the developer tools (F12) → Console run the command in §2.2 with the milestone ID from the address bar | Status **409** and `SUBMISSION_WINDOW_CLOSED` |
| 3 | Reload the page | Still "No submissions yet." (nothing was stored) |

#### 2.2 Console command for UAT-14 step 2

```js
const t = sessionStorage.getItem('cpms_token');
fetch('/api/milestones/<milestoneId>/submissions', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'UAT14 late attempt', link: 'https://example.com/uat14' }) }).then(async r => console.log(r.status, await r.text()));
```

## 3. Coverage of the acceptance criteria

### 3.1 Sprint 1

| AC | UAT case(s) | AC | UAT case(s) |
|---|---|---|---|
| AC-01-01 login | UAT-01, UAT-07 | AC-03-01 submit v1 | UAT-01 |
| AC-01-02 wrong credentials | UAT-07 | AC-03-02 resubmit, v1 unchanged | UAT-02, UAT-06 |
| AC-01-04 current user | UAT-07 (header) | AC-03-03 4th version refused | UAT-02 |
| AC-01-06 logout revokes token | UAT-06, UAT-07 | AC-03-04 days late | UAT-01 (on time), UAT-03 |
| AC-01-07 student on supervisor operation | UAT-05 | AC-03-05 versions in order | UAT-02, UAT-06 |
| AC-01-11 role home, logout to login | UAT-01, UAT-07 | AC-03-06 supervisor lists submissions | UAT-01, UAT-03 |
| AC-02-01 student sees own team | UAT-01 | AC-03-07 other team / supervisor: not found | UAT-05 |
| AC-02-02 supervisor sees assigned teams | UAT-01, UAT-05 | AC-03-09 submission validation | UAT-04 |
| AC-02-03 team out of scope: not found | UAT-05 | AC-03-12 student milestone page | UAT-01–UAT-04 |
| AC-02-05 create milestone | UAT-01 | AC-03-13 supervisor milestone page | UAT-01 |
| AC-02-06 unassigned supervisor cannot create | UAT-05 (no form, team not found) | AC-04-01 add feedback | UAT-01 |
| AC-02-07 student cannot create milestone | UAT-05 | AC-04-02 several feedback entries | UAT-06 |
| AC-02-08 milestone validation | UAT-03, UAT-04 | AC-04-03 student cannot add feedback | UAT-05 |
| AC-02-09 milestones by deadline | UAT-01 (list) | AC-04-04 unassigned supervisor: not found | UAT-05 |
| AC-02-10 milestone detail scope | UAT-05 | AC-04-06 feedback stays on its version | UAT-06 |
| AC-02-11 student dashboard | UAT-01 | AC-04-07 feedback in lists | UAT-01, UAT-06 |
| AC-02-12 supervisor form and errors | UAT-01, UAT-04 | AC-04-10 / AC-04-11 feedback UI | UAT-01, UAT-05 |

Not covered by manual UAT, because they cannot be observed through the user interface; they are covered
by the automated tests listed in each Sprint 1 contract: AC-01-03 (missing fields in the API request),
AC-01-05 (expired/malformed token), AC-01-08 (bcrypt hash), AC-01-09 (database unique constraints),
AC-01-10 (seed is idempotent; TEST-01-14 since `v0.2.0`), AC-02-04 / AC-03-10 / AC-04-08 (calls
without a token), AC-03-08 (supervisor calling the submission API), AC-03-11 (10 concurrent submissions),
AC-04-05 (5000/5001-character feedback), AC-04-09 (no edit/delete endpoint for feedback).

### 3.2 Sprint 2 and 3 (final release)

| Feature | AC covered by UAT | Case(s) |
|---|---|---|
| F-03 CHG-03 | AC-03-04 rev. (late within 7 days), AC-03-14..AC-03-18 (after 7 days refused, nothing stored) | UAT-03, UAT-14 |
| F-05 | AC-05-02, AC-05-03, AC-05-08, AC-05-09 | UAT-08 |
| F-06 | AC-06-01, AC-06-02, AC-06-07 | UAT-09 |
| F-07 | AC-07-01, AC-07-06 | UAT-10 |
| F-08 | AC-08-03, AC-08-05, AC-08-07, AC-08-08, AC-08-09 | UAT-11 |
| F-09 | AC-09-01, AC-09-02, AC-09-03, AC-09-07 | UAT-10, UAT-12, UAT-14 |
| F-10 | AC-10-01, AC-10-02, AC-10-04, AC-10-06 | UAT-12 |
| F-11 | AC-11-01, AC-11-05 | UAT-12 |
| F-12 | AC-12-01, AC-12-02, AC-12-06, AC-12-07 | UAT-12 |
| F-13 | AC-13-01..AC-13-04, AC-13-06, AC-13-07, AC-13-09, AC-13-10 | UAT-13 |

Not covered by manual UAT (API-only, concurrency, boundaries that need many records, or layout widths); they are covered
by the automated tests in each contract and in `docs/traceability.md`: for example AC-05-07 and AC-13-13 (concurrent
requests), AC-06-03..AC-06-05 and AC-12-04, AC-12-09 (invalid IDs and parameters), AC-11-08 (NFR-10 response time),
AC-10-07, AC-11-07, AC-12-08 (375 px and 1280 px, NFR-11), AC-13-12 (seed re-run keeps memberships).
