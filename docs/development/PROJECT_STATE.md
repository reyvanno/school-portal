# Project State

## Latest task update — Student/teacher data-flow refinement (2026-12-12)

- Preserved the existing local work. Added profile navigation at the sidebar bottom and a topbar profile/logout menu using the existing `/profile` route and logout event. Profile display now includes only additional Student fields proven by the DTO (gender and academic status); image and extended biodata are absent from the current profile schemas.
- Fixed a student attendance rendering chain that hid records whenever the session-detail notice appeared. Rows now render returned status/reason. The student contract still omits date and session relations.
- Assignment descriptions are converted to safe plain text. Submission file validation uses the ten extensions in the checked-in integration handoff and documented standard limits. Student task list reads the own-submission operation per displayed assignment; failed lookups remain “status belum tersedia,” not an inferred unsubmitted state.
- Teacher attendance overview now displays server-filtered `open` and `submitted` attendance-recording totals, explicitly distinct from lesson completion. Standalone report-card routes are student-only; homeroom routes remain unchanged.
- Backend gaps documented in `docs/handoff/BACKEND_REQUIREMENTS.md`: self-profile fields/photo, whole-year schedule, session-expanded student attendance, assignment author/task attachments/constraints, teaching completion/slot filtering, grade attribution/regrade.
- Build PASS (183 modules); `git diff --check` PASS. No npm test script. API runtime, upload, browser and UAT NOT_TESTED; V2 status remains subject to staging deployment confirmation.

## Latest task update — toast, navigation and login overhaul (2026-12-11)

- Created local branch `feature/ui-overhaul` from the previous branch HEAD because the requested branch did not exist locally or remotely. Existing eight unstaged changes were carried forward unchanged; all work remains unstaged.
- Repositioned the existing global Pinia toast viewport to the upper right, added type-specific SVG icons, persistent live region, close controls, responsive/safe-area sizing, and reduced-motion transitions. The store API, durations, and existing call sites are unchanged.
- Navbar now uses the same School Portal mark as the sidebar and shows profile name plus role from authenticated profile data. Logout still emits to the existing layout handler.
- Sidebar navigation is grouped into Akademik and Keuangan with collapsible accessible groups, route-aware auto-open, active state, and role filtering. Wali Kelas navigation remains untouched. Library is not registered in `src/modules/index.js`, so no Library menu was added.
- Login uses the responsive two-panel AuthLayout, password visibility control, validation and generic inline auth error, loading indicator, and global toast. Auth service, identifier format, session flow, request payload, and role mapping were not changed.
- Build: PASS (179 modules); `git diff --check`: PASS with Git line-ending notices. No test script. Browser and API runtime remain NOT_TESTED.

## Latest task update — lobby and student/teacher dashboard (2026-12-11)

- Redesigned the public lobby with a role-aware, responsive academic portal presentation, accessible mobile navigation, direct `/login` CTAs, keyboard Escape handling, focus styles, and reduced-motion support. Feature copy is static and does not claim live events, announcements, or aggregate statistics.
- Student/subject-teacher dashboard now keeps independent schedule and assignment states; student dashboard also reads the existing session-scoped bills list, and teacher dashboard displays today's attendance-session total from API pagination metadata. It renders returned rows only, with local retry/empty/loading feedback. It does not compute totals from paginated rows.
- API calls added in dashboard: `GET /api/v2/academy/learning-assignments?page=1&per_page=5` for both allowed roles; student-only `GET /api/v1/academy/fees/bills?page=1&per_page=3`; teacher-only `GET /api/v1/academy/attendance/sessions?date=...&page=1&per_page=5`. No identity ID is sent.
- Deployment/runtime status: NOT_TESTED for the new dashboard requests. OpenAPI 2.4.0 identifies V2 learning assignments as clone-only/not staged; historical selected list evidence does not resolve current deployment. No staging requests, browser checks, or UAT were performed.
- Public announcement/event API: not found in canonical OpenAPI or frontend services; lobby/dashboard do not display a feed.
- Validation: `npm.cmd run build` PASS (178 modules); `git diff --check` PASS with only Git's LF/CRLF conversion notices. No test script is defined. Branch is `feature/student-teacher`; no staging or commit was performed. Runtime, browser, and UAT remain NOT_TESTED.

## Latest task update — 2026-12-04 gradebook/report audit and API docs cleanup

- Audited gradebook/report menus, routes, exact auth role strings, services, response validators, list queries, and field mapping. Student and subject-teacher menu/route registrations match backend roles. Student uses session-scoped V2 report reads; subject teacher uses V1 read-only summary because V2 report GET excludes that role.
- Fixed documented list-filter passthrough; added semester selectors sourced through shared, paginated `/api/v1/academy/semesters`; and changed grades/reports pages to prefer backend subject/student/class/year labels where available, retaining ID fallbacks. This improves display but does not establish that any particular account has data.
- Historical 30-Nov evidence records HTTP 200 with 1 gradebook and 1 report for the `student_report` test identity, 2 reports for homeroom, and a valid empty report list for another student. Current localhost:8070 and configured proxy reachability checks failed. No authenticated request, browser UI test, or UAT occurred.
- API documentation now uses `docs/api/academy/openapi.yaml` v2.4.0 as the only canonical Academy contract. The root delivery copy, historical OpenAPI, handoffs, and evidence were moved into candidates/archive/handoff/evidence locations with canonical status labeled.
- Runtime remains NOT_TESTED for this task. OpenAPI 2.4.0 clone-only status conflicts with selected dated staging evidence and requires deployment/version reconciliation.

Updated: 2026-12-03 — academic grading and report workflow

## Current task

Latest task: implemented read-only homeroom dashboard, student list/detail, class attendance recap, and class schedule; reused shared gradebook/report read views. Removed Admin from the login selector and denied profiles without an allowed portal role. Odoo admin roles and backend APIs were not changed. API evidence and route state are documented below; no new backend requests or browser UAT were made.

## Feature status

- **IMPLEMENTED / API_CONNECTED:** Student and teacher dashboards/profile/schedule; student attendance history/recap; teacher session list/detail/create and returned-record updates; assignments list/detail/create-draft/update-draft/publish; student own submission GET/POST/revision; teacher submission content/review and score/feedback; gradebook/report-card reads; teacher manual component update in permitted draft gradebook; student itemized bills/detail/payments/receipt.
- **Current UI refinement:** Dashboard account status now reflects `active: false` as Nonaktif; profile displays `student_id` or `teacher_id` from the authenticated `/api/v1/auth/me` profile when present; invalid receipt `issued_at` renders a safe fallback instead of throwing during date formatting.
- **Runtime:** Existing historical GET evidence remains endpoint/role-specific. New Phase 2 V2 mutations, assignment detail, teacher attendance detail, attendance PUT, and gradebook PATCH are NOT_TESTED; Phase 2 operations are explicitly unavailable on staging in active OpenAPI.
- **Partial/blockers:** Attendance PUT only edits records returned by session detail. No roster source for an empty session; no active Academy submit-session route. Assignment cancel/archive has no contract. Report-card PDF endpoint not found.
- **Browser/UI verification:** NOT_TESTED (browser tool/session unavailable in this environment).
- **End-to-end UAT:** BLOCKED/NOT_TESTED; private staging credentials are distributed outside the workspace and cannot be used here.
- **Existing sanitized runtime evidence:** 30-Nov reports 31/31 expected HTTP statuses (24×200, 6×403, 1×404). Selected GETs are role/endpoint-specific; no mutation or Vue/browser proof.
- **Documentation discrepancy:** Active OpenAPI marks Phase 2 gradebook/report-card reads clone-only/unavailable on staging, while 30-Nov evidence records selected GET HTTP 200 responses. Backend deployment metadata needs reconciliation.
- **Excluded:** library, cooperative, homeroom, admin/master-data CRUD, and web account provisioning remain out of scope.

## Homeroom task update — 2026-12-03

- **Role discovered:** `homeroom_teacher` is explicitly present in active OpenAPI `Role`, route `x-roles`, and archived Odoo source. `school.homeroom.assignment` is the temporal teacher/class/year ledger. A teacher may hold multiple class assignments; the source prevents overlapping assignments for one class. Exact current status/dates are omitted from the API DTO.
- **Implemented / API_CONNECTED:** role-protected homeroom dashboard with assignment/student metadata and today's homeroom schedule; read-only scoped student list/search/pagination/detail; read-only attendance recap; shared V2 gradebook/report list and detail views for homeroom. No homeroom mutations.
- **Admin frontend access:** login selector no longer includes Admin; authentication profile must include a portal role (`student`, `subject_teacher`, or `homeroom_teacher`) or the frontend logs out/denies access. Dashboard, dev playground, and feature routes are role guarded; the technical ConnectionTest page is unregistered. Odoo admin roles, APIs, and unregistered Students/Teachers CRUD source files remain unchanged.
- **Historical runtime evidence:** sanitized 30-Nov evidence has homeroom attendance recap HTTP 200 and V2 report cards HTTP 200. OpenAPI still says the report operation is clone-only/not on staging. These results do not verify the new Vue UI. Homeroom assignment/student/schedule/gradebook requests and all browser UI are NOT_TESTED.
- **Scope/API gaps:** homeroom assignment DTO lacks state/date/class name; gradebook DTO lacks student/subject labels and no safe mapping join is used; V1 generic class-enrollments has no explicit homeroom `_read_scope` in archived controller source; report notes/finalize/publish and attendance mutations are not allowed/available for homeroom.
- **UI:** new pages have loading/error/empty/retry and responsive tables. Existing dashboard independent scrolling and toast system retained. Static user-copy scan found no API/HTTP/debug notice in portal pages.
- **Runtime/UI/UAT:** no new backend request, mutation, login, or browser test performed.

## Build and tests

- `npm.cmd run build`: PASS for end-to-end audit, 159 modules transformed (3.07 seconds).
- Automated test script: none in `package.json`; no separate test suite run.
- `git diff --check`: PASS; existing LF/CRLF warning on tracked `src/components/layout/AppSidebar.vue` only.
- Runtime/API requests: none sent; no mutation or backend data change occurred.

## Known blockers and risks

1. V2 Phase 2 write/detail runtime remains unverified or unavailable per endpoint-specific evidence; frontend integrations are contract/source-backed but runtime NOT_TESTED. Historical evidence confirms selected GETs only and must not be extrapolated across roles/endpoints.
2. Teacher submission GET V1 provides answer content, while score/feedback mutation uses V2; these versioned operations have not been runtime tested together.
3. Teacher attendance session creation does not create roster records in the inspected model. Detail returns existing records only, and frontend cannot add students without a documented roster endpoint.
4. No cancel/archive assignment, attendance-session submit, or report-card PDF endpoint was found in the active contract/source inspected.
5. Grade update/reopen is unsupported by the inspected backend transition: grading accepts submitted/late only and rejects graded records.
6. Student attendance history response contains no date/subject/class display fields; UI can only show session ID, status and reason from the documented record schema.
7. Receipt API exposes receipt JSON detail but no receipt PDF/download endpoint was found.
8. Browser rendering, login/session flow, and role-specific UAT remain NOT_TESTED.

## Next task

Resolve teacher attendance roster/session completion support with backend, verify endpoint-specific dashboard/finance/profile flows in authenticated browser UAT, and confirm V2 feature deployment/role coverage. Do not add session history fields or receipt download until API contract supports them. No credentials or session data are stored in the repo.
## Latest task update — CRUD and UI refinement (2026-12-02)

- Teacher grading and student result display remain IMPLEMENTED / API_CONNECTED. V1 teacher submission reads are combined with V2 grading; source enforces assigned-teacher scope and submitted/late-only grading. Graded submissions cannot be regraded. The ungraded V1 row may have max_score=null, so score upper-bound validation remains server-side.
- Teacher assignment create, draft update, and publish use V2 and remain IMPLEMENTED / API_CONNECTED. The V2 schema has no description or attachment. The V1 generic assignment route supports descriptions in archived source, but its assignment read scope does not match the role scope declared by OpenAPI, so the frontend must not use it until corrected.
- Student submission remains JSON text only (content, 1–20,000 chars). PDF upload is BLOCKED by the active contract: no multipart/base64/attachment field or upload route. No unsupported file input or fake upload was added.
- Shared Pinia toast now covers login/logout, session expiry, assignment actions, grading, and manual gradebook updates. Inline form validation and page-load errors remain inline.
- Dashboard shell now gives sidebar and content independent vertical scrolling, with a sticky brand and existing mobile drawer preserved.
- Build: PASS (Vite 8.3.1, 162 modules). No test script is present. No backend calls or browser UAT were performed; runtime/UI/UAT remain NOT_TESTED.

### Latest contract and UI audit correction

- Archived source includes generic V1 assignment collection/detail/create/update routes and serializer fields for description. However, `_read_scope` does not filter assignment reads to a student's own classes or a teacher's assigned teaching loads, contrary to OpenAPI `x-data-scope`; do not use that route to render user-scoped assignment data until fixed.
- Student revisions now use the explicit V2 revision POST with required content and reason. The source checks submission ownership and saves immutable revision rows. Runtime is NOT_TESTED.
- Technical API/runtime notices were removed from user pages. PDF workflow remains blocked; see `docs/handoff/BACKEND_REQUIREMENTS.md`.
### Toast coverage addendum

Teacher attendance record update success and backend failure are now routed through the shared toast notification system. This source change has not been browser-tested.
### Latest validation result — academic system audit

Build PASS: Vite 8.3.1 transformed 162 modules. package.json has no test script. No runtime/browser/UAT test or backend request was run. The V2 revision route is API_CONNECTED but NOT_TESTED; PDF remains BLOCKED. Final diff/status check pending.
### Final task state — SP-SCHOOL-PORTAL-ACADEMIC-SYSTEM-AUDIT

Build PASS (Vite 8.3.1, 162 modules); there is no test script. Branch feature/student-teacher; eight tracked modified files, no staged changes. Existing untracked files are retained. No backend request, mutation, or browser UAT. Current blockers: PDF/assignment description through safe scoped API, assignment V1 scope discrepancy, grade correction/history, attendance roster/session completion, and dashboard aggregates.

## Latest task update — submission visibility and dashboard UX (2026-12-03)

- Teacher assignment detail now filters the returned submission list locally by all, awaiting grade, graded, and not submitted status. The V1 response has no filter parameters; no API query was invented. The response exposes `student_id` only, so the UI does not synthesize a name.
- Student revision flow retains the server-returned `revision_number` after V2 POST. OpenAPI/source reviewed for this task expose no revision-history GET, so past revision content/reasons/timestamps remain BLOCKED and the UI does not claim to show them.
- Dashboard remains limited to real today-schedule data and session-profile fields. Assignment, grading, grade, and unpaid-bill totals are omitted because no scoped aggregate endpoint exists.
- API notice scan found no user-facing endpoint/version/HTTP/debug strings in in-scope pages. Existing plain-language capability notes for unavailable task instructions/PDF and attendance roster remain.
- Build and Git validation for this task: PASS (`npm.cmd run build`, `git diff --check`); no test script is configured. No backend request, mutation, browser interaction, or UAT was performed.

## Latest task update — academic grading and report workflow (2026-12-03)

- Existing gradebook screens are the supported teacher/student grade workflow. Teachers can PATCH existing manual components in draft gradebooks; submission components are updated by task grading and recalculated by Odoo. No component CRUD exists for `subject_teacher`.
- Student reads use V2 gradebook/report endpoints; archived source enforces report publication and student ownership. Teacher report summary uses V1 list/detail, whose archived source scopes records to the teacher and visible class. V1 response contains no grade lines. No teacher report mutation is permitted by the active contract.
- Legacy V1 `/grades` is not used: archived source has an unscoped teacher GET despite OpenAPI assigned-scope declaration and maps that resource to assignment submissions, not gradebook lines.
- Historical note from the earlier contract: the current OpenAPI 2.4.0 gradebook list now defines academic-year/semester/class/subject/teaching-assignment/student/state/search filters; current services forward validated filters. Labels are optional, and no component maximum is exposed in the gradebook DTO. Frontend does not invent score formulas or policy maxima.
- Archived V1 report-card source also permits student GET without enforcing self-scope. The student frontend stays on V2, but direct V1 access is a backend security gap.
- Runtime/UI/UAT remain NOT_TESTED; no API call or mutation occurred.

### Final validation — SP-GRADES-REPORTS

- `npm.cmd run build`: PASS (Vite 8.3.1, 162 modules).
- `npm.cmd run`: no test script; only dev/build/preview are configured.
- `git diff --check`: PASS with the existing `src/components/layout/AppSidebar.vue` LF-to-CRLF warning.
- Branch remains `feature/student-teacher`; no staged changes. Existing local modifications and untracked files remain preserved.
- Browser/runtime/UAT: NOT_TESTED. No backend request or mutation was made.

### Final validation — SP-SUBMISSION-DASHBOARD-UX

- `npm.cmd run build`: PASS (Vite 8.3.1, 162 modules).
- `npm.cmd run`: no test script; only dev/build/preview are configured.
- `git diff --check`: PASS; Git emitted the existing LF-to-CRLF warning for `src/components/layout/AppSidebar.vue`.
- Branch `feature/student-teacher`; no staged changes. Existing tracked modifications and untracked files remain preserved.
- Runtime/UI/UAT: NOT_TESTED. No backend request or mutation was made.

## Final validation — 2026-12-03

Homeroom module source and documentation are present. Build PASS (Vite 8.3.1, 172 modules); no test script is configured. git diff --check PASS with existing AppSidebar LF-to-CRLF warning. Branch remains eature/student-teacher; no staged files. Homeroom runtime/UI/UAT NOT_TESTED. Admin portal access is denied; Odoo roles/backend were not changed. ConnectionTest remains unregistered.

## Current task — API contract cleanup/migration 2.4.0 and homeroom integration (2026-12-04)

- Canonical `docs/api/academy/openapi.yaml` is 2.4.0. Root `openapi (2).yaml` SHA-256 matches canonical. Old 2.2.0 candidate, staging handoff, 30-Nov combined candidate, old ZIP, and all local artifacts are preserved; none were deleted or overwritten except the intended canonical file and docs layout. Changelog/README/integration notes point to current candidate.
- Root changelog, frontend handoff, and revision result identify `school_academy 19.0.1.10.0` as an isolated-clone candidate. No staging deployment proof. Handoff-referenced mirror/source package 1.10.0/manifest/test harness/evidence were not found; only older 1.8.1 source ZIP is in repo. Clone execution claims were not independently reproduced.
- API_CONNECTED source covers V2 assignment authoring, student text submit/revision, private multipart files, teacher submission/grading, gradebook display/manual component patch, report read/revision logs, homeroom report note/review, plus canonical Academy attendance roster/submit and homeroom monitoring. Legacy `/api/v1/attendance/*` is not used.
- Homeroom role is `homeroom_teacher`, exact auth/API spelling. Pages use role-guarded routes and role-filtered navigation. Homeroom is read-only for student, attendance recap and gradebook monitoring; only report note/review mutations are exposed within draft/generated state. Admin login/menu/active admin routes are denied; backend roles/API remain unchanged.
- Accuracy fix: gradebook component labels/`score_is_set` are validated and displayed; score 0 is distinct from unset. Manual component UI no longer assumes a 100-point policy cap. Attendance cannot be submitted with unsaved roster changes; unmarked stays null. A student with no submission does not trigger the private file-history endpoint that returns 404 for no owned submission.
- Build after the initial code state passed; final validation is pending after these additional edits. No backend request or mutation, browser UAT, or staging test was performed. YAML parser/test script availability remains to be checked. No test script expected in package.json from prior audit.
- Next: finish validation/document sync; obtain backend deployment/version-matched staging evidence and run authenticated student, subject_teacher, and homeroom browser UAT before claiming runtime/UI/UAT success.
### Final validation — 2026-12-04

- Build PASS (Vite 8.3.1, 176 modules); no test script is configured.
- `git diff --check` PASS with the existing AppSidebar line-ending warning. OpenAPI static version/path/hash checks pass; full YAML parser validation unavailable.
- Branch `feature/student-teacher`; no staging or commits. Runtime/API/browser/UAT remain NOT_TESTED.

### Validation closeout — 2026-12-04

- Build PASS (176 modules); no configured test script. `git diff --check` PASS with existing AppSidebar line-ending warning. Markdown link scan and JSON parsing PASS; canonical OpenAPI hash/version confirmed. YAML parser unavailable.
- Current authenticated staging and browser UI/UAT remain NOT_TESTED; only unauthenticated reachability attempts were made and did not establish a connection.

### Final closeout — 2026-12-04

- Gradebook/report lists now expose a semester filter backed by the shared session-scoped semester endpoint and validated contract query parameter. Source/build state: IMPLEMENTED/API_CONNECTED; current runtime NOT_TESTED, UI_VERIFIED and UAT_VERIFIED not claimed.
- Final build PASS (Vite 8.3.1, 178 modules); no test script. See WORKLOG for Git, link, JSON, OpenAPI hash, and YAML-parser validation results.

## Current task — teacher grade management and shared UI refinement (2026-12-04)

- Gradebooks page now offers contract-supported semester, logged-in teacher teaching-assignment, and generic search filters. Assignment options are fetched from the session-scoped V2 `teaching-assignments` GET with pagination; the UI does not use those IDs as an authorization boundary.
- Teacher grade update remains limited to PATCH of an existing manual component on a draft gradebook, including required reason. The backend owns score range, recalculation, persistence, and returned values. Student and homeroom are not granted new mutations.
- Shared design refinements: global color/state tokens, input focus consistency, reduced-motion behavior, authenticated dashboard surface/table refinements, login readability/mobile sizing, and lobby color token alignment. Route/auth/API contracts are unchanged.
- Staging variables were absent in the Codex process. No ngrok reachability/authentication check or HTTP request was attempted; staging identity, runtime, browser, responsive device testing, and UAT are NOT_TESTED. Any staging PATCH still requires explicit approval.
- Source-level implementation is complete for this slice. `npm.cmd run build` PASS (Vite 8.3.1, 178 modules); `git diff --check` PASS with the existing AppSidebar LF/CRLF warning. No test script is configured. No staging or browser verification occurred.

## UI overhaul validation closeout — 2026-12-11

- Branch: `feature/ui-overhaul`.
- Toast, navbar, sidebar, and login source changes are implemented. Sidebar icon rendering reference and active-group collapse behavior were corrected during final review.
- `npm.cmd run build`: PASS (179 modules); `git diff --check`: PASS with LF-to-CRLF notices only. No test script is configured.
- Browser/responsive rendering, login runtime, and API runtime: NOT_TESTED. No credentials or backend requests were used.
- Changes remain unstaged/uncommitted; all prior local modifications are preserved.
## Reference-based UI and sidebar follow-up - 2026-12-11

- Five visual files were inspected. They are present locally as `.webp.jpeg` files; all remain untouched.
- Shared School Portal tokens and authenticated-shell styling now align registered pages to the reference navy sidebar, white breadcrumb topbar, pale content background, and restrained card/table treatment.
- Sidebar child navigation now uses RouterLink custom navigation with explicit Vue Router navigate, route-aware group expansion, mobile drawer closure after navigation, and accessible disclosure controls. Role guards are unchanged.
- No new API operations. Profile fields, schedule/task/fee/dashboard data continue to come from existing sources. Announcements, cooperative orders, and extended student biodata are not fabricated.
- E-Library service and route source exist, but the library route is absent from `src/modules/index.js`; the module was not activated and no menu item was added.
- `npm.cmd run build`: PASS (181 modules). Final `git diff --check` and status audit pending. Browser visual checks and role login UAT remain NOT_TESTED.
- Final validation: build PASS (181 modules); `git diff --check` PASS with line-ending notices only. Static navigation audit: 15/15 menu paths match active registered routes; no active Library route. No test script or browser automation is available. Browser/API/runtime/UAT remain NOT_TESTED.
- Final Git check: `feature/ui-overhaul`, no staged changes. Existing local modifications and reference assets remain intact; no Git history/branch mutation.
## Latest task update — reference layouts and independent sidebar groups (2026-12-11)

- Branch remains `feature/ui-overhaul`; all existing local modifications and untracked design assets were preserved.
- Reviewed all five `design-references/*.webp.jpeg` images. Refined student/teacher dashboard layout, profile two-panel composition, weekly schedule grid based on received API records, and payment history table.
- Sidebar accordion now uses per-group open state. Opening or closing a group does not reset the others; route changes open the active group and preserve previously opened groups. Menu visibility continues to use existing role data and active routes.
- No API endpoint, payload, auth store/service, route guard, or backend behavior changed. No fake announcements, finance actions, profile fields, cooperative data, or library page were added. Library remains inactive in `src/modules/index.js`.
- Build PASS (Vite 8.3.1, 181 modules). All 16 sidebar submenu paths matched active routes and route roles. `git diff --check` pending final closeout. Browser interaction, runtime API, and UAT remain NOT_TESTED because no browser automation/runtime session is available.
### Validation closeout — 2026-12-11

Final `git diff --check` passed (line-ending notices only). Branch remains `feature/ui-overhaul`; no staged changes. Browser/UI runtime and UAT remain NOT_TESTED due to unavailable browser tooling. Build passed with 181 transformed modules.
