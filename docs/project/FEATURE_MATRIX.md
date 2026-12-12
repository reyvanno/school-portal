# Feature Matrix

## Student/teacher refinement — 2026-12-12

| Feature | Source status | Contract/permission | Runtime/UI |
|---|---|---|---|
| Profile display | PARTIAL | V1 student/teacher detail, own/assigned | Build verified; runtime NOT_TESTED. Profile photo and extended biodata absent. |
| Annual student/teacher schedule | BLOCKED_BACKEND | V2 personal schedule only today/week/semester; schedule-slot list admin-only | NOT_TESTED |
| Student attendance history | PARTIAL | Student-only history, basic record fields | Rendering bug fixed; session details unavailable. Runtime NOT_TESTED. |
| Student assignment status | API_CONNECTED | Assignment list + self-submission GET | Per displayed task; failures remain unknown. Runtime NOT_TESTED. |
| Student multipart submission | API_CONNECTED | Self-scoped multipart, handoff-listed formats | Build only; upload/scanner/config NOT_TESTED. |
| Teacher task attachments/links | BLOCKED_BACKEND | No task attachment/link fields or operations found | No simulated controls added. |
| Teacher attendance overview | API_CONNECTED | Session list `open`/`submitted` server filters | Counts recording state only; runtime NOT_TESTED. |
| Teacher grade component update | API_CONNECTED | GET/detail + PATCH existing manual component | No create/delete/regrade contract; runtime NOT_TESTED. |
| Report card routes | IMPLEMENTED | Standalone route student-only; homeroom uses its separate scoped routes | Static route source checked; browser NOT_TESTED. |

Statuses distinguish UI, API code, runtime evidence, browser verification, and end-to-end UAT. `RUNTIME_VERIFIED` means documented staging HTTP evidence exists for the indicated request; it does not mean the Vue page was browser-tested.

**Current UAT run:** `NOT_TESTED` for all browser workflows. No browser automation/control tool or authenticated browser session is available in this environment, and private staging credentials are not present in the workspace. Do not promote any row to `UI_VERIFIED` or `UAT_VERIFIED` based on the 30-Nov HTTP evidence.

## Shared UI shell update — 2026-12-11

| Component | Source status | Runtime/browser | Notes |
|---|---|---|---|
| Global toast | IMPLEMENTED | NOT_TESTED | Existing Pinia API retained; upper-right global viewport, four types, icons, close, auto-dismiss, live region, responsive and reduced-motion support. |
| Navbar | IMPLEMENTED | NOT_TESTED | Product mark, page name, authenticated user name/role, and existing logout event. |
| Sidebar | IMPLEMENTED | NOT_TESTED | Collapsible Academy/Finance groups, active route auto-open, role-filtered entries, mobile close and Escape. Wali Kelas menu unchanged. Library omitted because its routes are not registered in the module router. |
| Login page | IMPLEMENTED | NOT_TESTED | Responsive AuthLayout, password visibility, validation/error/loading, and existing toast. No auth request/session contract changed. |

No `UI_VERIFIED` or `UAT_VERIFIED` status is claimed for this update; production build only verifies compilation.

## Quick audit — student and subject teacher (2026-12-11)

| Area | Student | Subject teacher | API/runtime note |
|---|---|---|---|
| Authentication/profile | IMPLEMENTED | IMPLEMENTED | Session profile uses `GET /api/v1/auth/me`; historical HTTP evidence exists, current browser flow NOT_VERIFIED. |
| Dashboard | PARTIAL | PARTIAL | Schedule `GET /api/v2/academy/my-schedule?scope=today`; tasks `GET /api/v2/academy/learning-assignments`; student bills `GET /api/v1/academy/fees/bills`; teacher session count from `GET /api/v1/academy/attendance/sessions?date=...` metadata. New dashboard calls runtime NOT_VERIFIED for this view. No submission/grade aggregate or public event/announcement endpoint found. |
| Schedule | IMPLEMENTED | IMPLEMENTED | V2 personal schedule and role-scoped page; selected historical week requests have HTTP evidence, dashboard today query is NOT_VERIFIED. |
| Assignments | IMPLEMENTED | PARTIAL | V2 scoped learning-assignment list/detail; teacher create/update/publish paths exist. OpenAPI 2.4.0 marks Phase 2 operations clone-only/not staged; historical list evidence conflicts with that deployment note. |
| Submission/revision | IMPLEMENTED | PARTIAL | Student own submission and V2 revision; teacher submission/review/grading pages/services exist. Current runtime and end-to-end flow NOT_VERIFIED. |
| Grades/report cards | IMPLEMENTED | PARTIAL | Student own gradebook/report reads; teacher scoped gradebook/manual-component update and read-only report summary. V2 clone-only status conflicts with selected historical HTTP evidence; current deployment NOT_VERIFIED. |
| Attendance | IMPLEMENTED | PARTIAL | Student V1 own history/recap; teacher V1 session list/detail and contract-backed writes. Evidence is operation/role-specific; current dashboard/browser NOT_VERIFIED. |
| Finance | IMPLEMENTED | NOT_IMPLEMENTED | Student bill/payment/receipt read service and pages exist; teacher finance is out of scope. Selected bill HTTP evidence only; payment/receipt runtime not established. |
| Announcements/events | NOT_IMPLEMENTED | NOT_IMPLEMENTED | No public announcement/event operation found in canonical OpenAPI or frontend services; no fabricated feed added. |

The lobby and dashboard source changes in this task do not imply current staging deployment or browser verification. Existing historical evidence remains limited to its documented endpoint and test identity.

Audit reconciliation: older attendance notes below that state no active teacher roster or session-submit route are superseded by canonical OpenAPI 2.4.0 and the current attendance service (`GET .../{session_id}/students`, `POST .../{session_id}/submit`). Runtime/UAT for those operations remains NOT_TESTED.

| Feature | Role | UI | API | CRUD | Runtime | UI verification | UAT | Notes |
|---|---|---|---|---|---|---|---|---|
| Authentication/profile | student, subject_teacher | IMPLEMENTED | API_CONNECTED | Read profile/login/logout | PARTIAL | NOT_TESTED | NOT_TESTED | Profile uses self-scoped `/api/v1/auth/me`; displays session-provided student/teacher relation ID where present; custom frontend login flow not proven end-to-end |
| Dashboard | student, subject_teacher | IMPLEMENTED | API_CONNECTED | Read summary/schedule | PARTIAL | NOT_TESTED | NOT_TESTED | Uses V2 schedule `scope=today`; evidence reviewed proves `week`, not this dashboard request. Account status reflects active=true/false distinctly |
| Schedule | student | IMPLEMENTED | API_CONNECTED | Read | RUNTIME_VERIFIED | NOT_TESTED | NOT_TESTED | V2 `my-schedule`; staging evidence has nonempty `week` result |
| Schedule | subject_teacher | IMPLEMENTED | API_CONNECTED | Read | RUNTIME_VERIFIED | NOT_TESTED | NOT_TESTED | V2 `my-schedule`; staging evidence has nonempty `week` result |
| Attendance history/recap | student | IMPLEMENTED | API_CONNECTED | Read | PARTIAL | NOT_TESTED | NOT_TESTED | V1 `attendance/my`, recap and semester references; history schema provides session_id/status/reason but no session date/subject label; evidence is split across handoff/UAT; no UI UAT |
| Attendance sessions list/create | subject_teacher | IMPLEMENTED | API_CONNECTED | Read and open a session from own schedule | RUNTIME_VERIFIED (historical GET); create NOT_TESTED | NOT_TESTED | NOT_TESTED | POST uses slot/date from own V2 schedule; backend rechecks actual teacher/occurrence |
| Attendance session detail/records | subject_teacher | IMPLEMENTED | API_CONNECTED | Read and update returned records | NOT_TESTED for subject_teacher/mutation | NOT_TESTED | NOT_TESTED | PUT exposed only for records included by detail; session source creates no roster records and no active roster GET was found |
| Learning assignments | student | IMPLEMENTED | API_CONNECTED | Read list | RUNTIME_VERIFIED | NOT_TESTED | NOT_TESTED | V2 list GET tested; assignment detail/submission endpoints not staging-verified |
| Learning assignments | subject_teacher | IMPLEMENTED | API_CONNECTED | Read list | RUNTIME_VERIFIED | NOT_TESTED | NOT_TESTED | V2 list GET tested; mutations unavailable/unverified |
| Assignment detail | student | IMPLEMENTED | API_CONNECTED | Read only | BLOCKED (not available on staging) | NOT_TESTED | NOT_TESTED | GET detail contract/source shape implemented; backend docs explicitly say clone-tested and unavailable on staging |
| Assignment detail | subject_teacher | IMPLEMENTED | API_CONNECTED | Read only | BLOCKED (not available on staging) | NOT_TESTED | NOT_TESTED | Backend source applies teaching-assignment scope; no staging detail test |
| Assignment authoring | subject_teacher | IMPLEMENTED | API_CONNECTED | Create draft, update draft, publish | NOT_TESTED | NOT_TESTED | NOT_TESTED | V2 contract/source-backed with CSRF and teacher assignment scope; no cancel/archive operation in active contract; phase2 endpoints noted unavailable on staging |
| Assignment submission/revision | student | IMPLEMENTED | API_CONNECTED | V1 GET/POST own submission; V2 POST revision | NOT_TESTED | NOT_TESTED | NOT_TESTED | Revision response exposes revision_number, but no read endpoint returns immutable revision contents/reasons; PDF remains blocked |
| Submission review/grading/feedback | subject_teacher | IMPLEMENTED | API_CONNECTED | Read content, first grade, feedback | NOT_TESTED | NOT_TESTED | NOT_TESTED | V1 scoped submissions GET returns student_id but no student name; page filters the loaded response locally by state (API has no filter parameter). V2 POST grade writes score/feedback. Already-graded records cannot be regraded |
| Gradebooks | student | IMPLEMENTED | API_CONNECTED | Read | RUNTIME_VERIFIED (selected historical GET) | NOT_TESTED | NOT_TESTED | V2 session-scoped list/detail. Current OpenAPI supports academic-year, semester, class, subject, teaching-assignment, student, state, and search filters; student display fields are optional in DTO. Current staging deployment remains unverified |
| Gradebooks | subject_teacher | IMPLEMENTED | API_CONNECTED | Read | RUNTIME_VERIFIED (historical list 200, empty) | NOT_TESTED | NOT_TESTED | V2 assigned teaching scope. Current list UI filters by semester, own teaching assignment and contract search; returned student/class/subject labels are displayed when supplied. Current staging deployment remains unverified |
| E-Report/report cards | student | IMPLEMENTED | API_CONNECTED | Read | RUNTIME_VERIFIED (selected GETs) | NOT_TESTED | NOT_TESTED | Student frontend uses V2 source-scoped own published/locked reports. Archived V1 report list/detail has a student self-scope discrepancy; no PDF route |
| E-Report/report cards | subject_teacher | PARTIAL | API_CONNECTED | Read summary only via V1 | NOT_TESTED | NOT_TESTED | NOT_TESTED | V1 source scopes teacher to allowed report/class, but DTO has only student_id/semester/status/published_at, no grade lines. V2 detail excludes subject_teacher; all report mutations are admin-only |
| School fees | student | IMPLEMENTED | API_CONNECTED | Read | RUNTIME_VERIFIED (selected bills case) | NOT_TESTED | NOT_TESTED | V1 itemized bills, payments, receipt details; separate from legacy SPP. Receipt endpoint returns JSON detail; no PDF/download operation found. Not every endpoint/state tested |
| Gradebook manual components | subject_teacher | IMPLEMENTED | API_CONNECTED | Update existing manual component in draft | NOT_TESTED | NOT_TESTED | NOT_TESTED | V2 PATCH requires component_id/raw_score/reason; backend verifies assigned teaching load, draft state, manual policy line, and policy score range. Component CRUD is not granted to teacher |
| Attendance record management | subject_teacher | IMPLEMENTED (partial roster) | API_CONNECTED | Update returned records | NOT_TESTED | NOT_TESTED | NOT_TESTED | V1 PUT requires non-empty record list; UI only edits records from session detail. No roster endpoint is used or inferred |
| Teacher assignment cancel/archive | subject_teacher | NOT_IMPLEMENTED | NOT_TESTED | Not supported by active contract | BLOCKED | NOT_TESTED | NOT_TESTED | No cancellation/archive route in active Phase 2 contract/source |

Excluded: library, cooperative, homeroom workflows, admin/master-data CRUD, and web account provisioning. Existing legacy/untracked code is preserved but is not part of active scope.

## 2026-12-02 implementation update

| Feature | Role | UI/API status | Runtime/UI/UAT | Update |
|---|---|---|---|---|
| Assignment create/edit/publish | subject_teacher | IMPLEMENTED / API_CONNECTED | NOT_TESTED / NOT_TESTED / NOT_TESTED | Existing V2 workflow retained. Current V2 assignment schema has title, teaching assignment, semester and due date; it has no description or attachment. |
| Submission/revision | student | IMPLEMENTED / API_CONNECTED (text JSON only) | NOT_TESTED / NOT_TESTED / NOT_TESTED | V1 `IntegratedSubmitRequest` requires `content` of 1–20,000 characters. PDF upload is BLOCKED: no multipart/base64/file field or upload endpoint is defined. |
| Submission review/grading | subject_teacher | IMPLEMENTED / API_CONNECTED | NOT_TESTED / NOT_TESTED / NOT_TESTED | V1 scoped submission GET plus V2 grade POST. Backend source permits submitted/late only and rejects a second grade; upper bound is enforced by backend because pre-grade `max_score` is null. |
| Student grade/feedback visibility | student | IMPLEMENTED / API_CONNECTED | NOT_TESTED / NOT_TESTED / NOT_TESTED | Session-scoped V1 own-submission response provides score, max_score and teacher_feedback after grading. |
| Action notifications | student, subject_teacher | IMPLEMENTED | UI NOT_TESTED / UAT NOT_TESTED | Shared Pinia toast supports success/error/warning/info, timeout, manual close, multiple items and safe message redaction. |
| Independent sidebar/content scrolling | student, subject_teacher | IMPLEMENTED | UI NOT_TESTED / UAT NOT_TESTED | Dashboard shell is viewport bounded; sidebar and content scroll independently; mobile drawer behavior retained. |

The generic V1 assignment collection/detail route does exist in the archived source and its resource serializer supports description. However, the source `_read_scope` does not add an assignment ownership/class filter even though OpenAPI declares role-scoped data. It must not be used for student/teacher reads until that scope is corrected. V2 is scope-filtered but does not expose description. Treat this as a source/OpenAPI authorization discrepancy plus a V2 DTO gap.

## Teacher grade management follow-up — 2026-12-04

| Feature | Role | UI | API | Runtime | UI verification | UAT | Notes |
|---|---|---|---|---|---|---|---|
| Gradebook selection | subject_teacher | IMPLEMENTED | API_CONNECTED | NOT_TESTED | NOT_TESTED | NOT_TESTED | List filters by semester, the teacher's session-scoped teaching assignment, and generic contract search. No manual teacher/student ID is sent. |
| Manual grade update | subject_teacher | IMPLEMENTED | API_CONNECTED | NOT_TESTED | NOT_TESTED | NOT_TESTED | Existing manual components only; draft gradebook only; required reason; backend validates policy range and returns recalculated authoritative gradebook. No staging mutation was performed. |

The active OpenAPI 2.4.0 marks the gradebook Phase 2 contract as clone-tested/unavailable on staging, while historical evidence records selected GET 200 responses. Current deployment remains unverified. UI/browser and end-to-end status remain NOT_TESTED.

## Operation-level audit (student and subject_teacher)

| Module | Role | Operation | Endpoint | UI | API | Runtime | Status |
|---|---|---|---|---|---|---|---|
| Authentication | student, subject_teacher | GET profile/session | GET `/api/v1/auth/me` | IMPLEMENTED | API_CONNECTED | RUNTIME_VERIFIED (historical role evidence) | IMPLEMENTED |
| Authentication | student, subject_teacher | Login/logout | POST `/api/v1/auth/login`, POST `/api/v1/auth/logout` | IMPLEMENTED | API_CONNECTED | NOT_TESTED in browser | NOT_TESTED |
| Dashboard | both | Today schedule and account summary | GET `/api/v2/academy/my-schedule?scope=today` + `/api/v1/auth/me` | IMPLEMENTED (schedule only) | API_CONNECTED | NOT_TESTED for `today` | PARTIAL | Does not claim assignment, grading, grade, or fee totals because no scoped aggregate endpoint exists |
| Profile | both | Own profile read | GET `/api/v1/auth/me` | IMPLEMENTED | API_CONNECTED | RUNTIME_VERIFIED for endpoint, UI NOT_TESTED | IMPLEMENTED (read-only) |
| Profile | both | Update profile | No self-update route used | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | BLOCKED / admin-managed |
| Schedule | both | Own schedule list | GET `/api/v2/academy/my-schedule` | IMPLEMENTED | API_CONNECTED | RUNTIME_VERIFIED for selected `week` cases | IMPLEMENTED (read-only) |
| Assignments | student | List/detail published assigned work | GET `/api/v2/academy/learning-assignments[/{id}]` | IMPLEMENTED | API_CONNECTED | list historical 200; detail NOT_TESTED | PARTIAL |
| Assignments | subject_teacher | List/detail and teaching assignment options | GET `/api/v2/academy/learning-assignments[/{id}]`, GET `/api/v2/academy/teaching-assignments` | IMPLEMENTED | API_CONNECTED | NOT_TESTED for Phase 2 detail | PARTIAL |
| Assignments | subject_teacher | Create draft/update draft/publish | POST/PATCH `/api/v2/academy/learning-assignments[/{id}]`; POST `/{id}/publish` | IMPLEMENTED | API_CONNECTED | NOT_TESTED | PARTIAL |
| Assignments | subject_teacher | Delete/cancel/archive | No active scoped operation found | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | BLOCKED |
| Submission | student | Read own text submission / initial submit | GET/POST `/api/v1/academy/assignments/{id}/my-submission` and `/submit` | IMPLEMENTED | API_CONNECTED | NOT_TESTED | PARTIAL |
| Submission | student | Create immutable text revision with reason | POST `/api/v2/academy/submissions/{submission_id}/revisions` | IMPLEMENTED | API_CONNECTED | NOT_TESTED; Phase 2 unavailable on staging | PARTIAL |
| Submission | student | PDF upload/download | No file endpoint/field in active contract | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | BLOCKED |
| Submission review | subject_teacher | List/read student text submission | GET `/api/v1/academy/assignments/{id}/submissions` | IMPLEMENTED | API_CONNECTED | NOT_TESTED for teacher runtime | PARTIAL |
| Grading | subject_teacher | First grade + feedback | POST `/api/v2/academy/submissions/{id}/grade` | IMPLEMENTED | API_CONNECTED | NOT_TESTED | PARTIAL |
| Grading | subject_teacher | Regrade/correct already graded submission | No active endpoint; source rejects graded state | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | BLOCKED |
| Gradebook | both | List/detail | GET `/api/v2/academy/gradebooks[/{id}]` | IMPLEMENTED | API_CONNECTED | selected read evidence; role/detail coverage partial | PARTIAL |
| Gradebook | subject_teacher | Update manual component | PATCH `/api/v2/academy/gradebooks/{id}/components` | IMPLEMENTED | API_CONNECTED | NOT_TESTED | PARTIAL |
| Attendance | student | History/recap | GET `/api/v1/academy/attendance/my`, `/my/recap` | IMPLEMENTED | API_CONNECTED | historical GET evidence; full coverage partial | PARTIAL |
| Attendance | subject_teacher | List/open/detail/update existing records | GET/POST sessions; GET detail; PUT records under `/api/v1/academy/attendance/sessions` | IMPLEMENTED (partial roster) | API_CONNECTED | list GET historical 200; detail teacher/POST/PUT NOT_TESTED | PARTIAL |
| Attendance | subject_teacher | Roster initialization/session completion | No active roster or submit-session operation | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | BLOCKED |
| Report cards | student | List/detail | GET `/api/v2/academy/report-cards[/{id}]` | IMPLEMENTED | API_CONNECTED | selected list evidence; detail coverage partial | PARTIAL |
| Report cards | student | Download PDF | No PDF endpoint found | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | BLOCKED |
| Finance | student | Bills/detail/payments/receipt information | GET `/api/v1/academy/fees/bills[/{id}]`, `/payments`, `/receipts/{id}` | IMPLEMENTED | API_CONNECTED | bill example 200; payment/receipt runtime incomplete | PARTIAL |
| Finance | student | Create payment/reverse/update bill | No student mutation used or authorized in frontend | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | Out of student scope |

No DELETE/archive operation is enabled for student or subject_teacher workflows. Historical HTTP evidence does not establish UI/UAT, and Phase 2 mutations remain `NOT_TESTED`.
### Notification coverage addendum

Teacher attendance record update success and backend failure now use the shared toast system. Browser verification remains NOT_TESTED.

## 2026-12-03 workflow/UI follow-up

| Feature | Role | UI/API status | Runtime/UI/UAT | Update |
|---|---|---|---|---|
| Submission status filter | subject_teacher | IMPLEMENTED / API_CONNECTED (existing assignment submission GET) | NOT_TESTED / NOT_TESTED / NOT_TESTED | Filter is presentation-only over the response for the current assignment; no API filter parameter was invented. |
| Student-readable revision counter | student | IMPLEMENTED / API_CONNECTED (V2 revision response) | NOT_TESTED / NOT_TESTED / NOT_TESTED | Current `revision_number` is shown only when returned. Revision content/reason history is not exposed by a read contract and remains BLOCKED. |
| Dashboard academic activity totals | both | PARTIAL / API_CONNECTED for today schedule and session profile only | NOT_TESTED / NOT_TESTED / NOT_TESTED | Assignment/submission/grade/fee totals remain omitted rather than computed from incomplete pages. |

## 2026-12-03 academic grading/report workflow audit

| Module | Role | Operation | Endpoint | UI | API | Runtime | Status |
|---|---|---|---|---|---|---|---|
| Gradebook | student, subject_teacher | GET list/detail | GET `/api/v2/academy/gradebooks[/{gradebook_id}]` | IMPLEMENTED | API_CONNECTED | Historical selected list GETs only; detail NOT_TESTED | CONTRACT_CONFIRMED / SOURCE_CONFIRMED; role/runtime coverage partial |
| Gradebook | subject_teacher | Update existing manual score | PATCH `/api/v2/academy/gradebooks/{gradebook_id}/components` `{component_id,raw_score,reason}` | IMPLEMENTED | API_CONNECTED | NOT_TESTED; Phase 2 marked unavailable on staging | CONTRACT_CONFIRMED / SOURCE_CONFIRMED / NOT_TESTED |
| Assessment configuration | subject_teacher | Read policy | GET `/api/v2/academy/assessment-policies` | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | Contract lists teacher, but not wired; response only clone-tested and no detail route |
| Assessment configuration | subject_teacher | Create/edit/delete component/policy | No teacher mutation endpoint; policy POST is admin-only; no PATCH/DELETE | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | BLOCKED by endpoint role and absent operations |
| Report card | subject_teacher | GET list/detail summary | GET `/api/v1/academy/report-cards[/{id}]` | IMPLEMENTED read-only | API_CONNECTED | NOT_TESTED for teacher | CONTRACT_CONFIRMED / SOURCE_CONFIRMED / NOT_TESTED |
| Report card | subject_teacher | Grade lines, finalize, publish, revise | V2 GET omits subject_teacher; V1 DTO lacks lines; mutations admin-only | NOT_IMPLEMENTED | NOT_IMPLEMENTED | NOT_TESTED | BLOCKED by response/role contract |
| Report card | student | GET own published report list/detail | GET `/api/v2/academy/report-cards[/{report_id}]` | IMPLEMENTED | API_CONNECTED | Historical selected HTTP 200; frontend NOT_TESTED | CONTRACT_CONFIRMED / SOURCE_CONFIRMED; runtime is endpoint/role-specific |
| Legacy assignment grades | student, subject_teacher | GET/POST/PATCH `/api/v1/academy/grades[/{id}]` | Not used for gradebook UI | NOT_IMPLEMENTED | NOT_IMPLEMENTED | Historical status not sufficient; teacher GET scope discrepancy | BLOCKED from integration until backend fixes teacher read scope and confirms relationship to gradebook |

## Homeroom teacher and portal role update — 2026-12-03

| Feature / operation | Role | UI | API | Runtime | UI/UAT | Notes |
|---|---|---|---|---|---|---|
| Class dashboard, assignment/classes | homeroom_teacher | IMPLEMENTED | API_CONNECTED | NOT_TESTED | NOT_TESTED | V1 GET `/api/v1/academy/homeroom-assignments`; DTO exposes IDs and archive `active` only, not effective state/date or class labels. |
| Class student list/search/page | homeroom_teacher | IMPLEMENTED | API_CONNECTED | NOT_TESTED | NOT_TESTED | V1 GET `/api/v1/academy/students`; name-only search, server pagination. Scope depends on backend role/ORM record rules. |
| Student read-only detail | homeroom_teacher | IMPLEMENTED | API_CONNECTED | NOT_TESTED | NOT_TESTED | V1 GET `/api/v1/academy/students/{id}`; backend rechecks record scope. No edit controls or parent details. |
| Class attendance recap | homeroom_teacher | IMPLEMENTED | API_CONNECTED | RUNTIME_VERIFIED (historical sanitized GET 200) | NOT_TESTED | V1 GET `/api/v1/academy/attendance/homeroom/recap?class_id&semester_id`; source checks active assignment and semester/year. No mutations. |
| Class schedule (dashboard today) | homeroom_teacher | IMPLEMENTED | API_CONNECTED | NOT_TESTED | NOT_TESTED | V2 GET `/api/v2/academy/my-schedule?view=homeroom&class_id&scope=today`; backend validates class/date. |
| Class grade monitoring | homeroom_teacher | IMPLEMENTED (read-only) | API_CONNECTED | NOT_TESTED for homeroom; OpenAPI clone-only metadata | NOT_TESTED | Reuses gradebook GET list/detail. DTO exposes enrollment/subject IDs and scores but no student/subject labels; no unsafe join added. |
| Class report monitoring | homeroom_teacher | IMPLEMENTED (read-only) | API_CONNECTED | RUNTIME_VERIFIED (historical sanitized V2 GET 200) | NOT_TESTED | V2 report list/detail/lines. No notes/edit/finalize/publish/PDF. OpenAPI clone-only description conflicts with dated 30-Nov 200 evidence. |
| Portal login/dashboard routes | student, subject_teacher, homeroom_teacher | IMPLEMENTED | N/A | NOT_TESTED | NOT_TESTED | Login has student NISN / teacher NIP options. Profiles without a portal role are logged out/denied; protected dashboard/utility and module routes require roles. |
| Admin role access from frontend | system_admin, academic_admin | REMOVED/DENIED | N/A | NOT_TESTED | NOT_TESTED | No login choice or active admin route/menu; dormant CRUD modules remain unregistered. Odoo roles/APIs are untouched. |

The homeroom scope update supersedes earlier student/subject-teacher-only scope notes. It does not activate Library, Cooperative, Admin/master-data, or account provisioning workflows. Static route/source inspection is not browser verification.

## Contract migration 2.4.0 and homeroom integration — 2026-12-04

This update supersedes earlier statements below that roster, attendance submit, homeroom report notes/review, and file upload do not have an API contract. The endpoints are present in the repository canonical 2.4.0 OpenAPI and frontend services/pages are API_CONNECTED. OpenAPI/addon are clone-only candidates; staging deployment and Vue/browser UAT are NOT_TESTED. The report does not independently verify the referenced clone implementation because the 1.10.0 source, mirror, manifest, harness, and evidence files were absent.

| Feature / role | UI | API | Contract/source status | Runtime | UI/UAT | Current detail |
|---|---|---|---|---|---|---|
| Assignments — student and subject_teacher | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED, source package unavailable | NOT_TESTED | NOT_TESTED | V2 list/detail; teacher POST draft, PATCH draft, DELETE eligible draft, POST publish. Description, component/type/max score supported. |
| Submission text/revision — student | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED | NOT_TESTED | NOT_TESTED | V2 GET/PUT own-submission and POST revisions `{content,reason}`; response `score_is_set` distinguishes unset from zero. |
| Submission files — student/subject_teacher | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED | NOT_TESTED | NOT_TESTED | Student multipart files + CSRF; student/authorized teacher file history and clean-only private download. Formats and server limits follow contract/configuration; no fake URL. |
| Submission review/grading — subject_teacher | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED | NOT_TESTED | NOT_TESTED | V2 assignment submissions and grade POST; backend recalculates gradebook. Regrade remains unsupported. |
| Gradebook — student/subject_teacher | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED | NOT_TESTED | NOT_TESTED | V2 list/detail, PATCH existing manual component only. Component labels and `score_is_set` are displayed when returned; final score is backend-owned. |
| Homeroom dashboard/students | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; role `homeroom_teacher` exact | NOT_TESTED | NOT_TESTED | Assignment-scoped summary, V1 class/year-filtered students and enrollment join; read-only, no master CRUD. |
| Homeroom attendance | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED | NOT_TESTED | NOT_TESTED | V1 homeroom recap read; names loaded only from class/year-filtered student API. Name lookup failure is surfaced and does not synthesize names. |
| Homeroom grade monitoring | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED | NOT_TESTED | NOT_TESTED | V2 gradebook-monitoring with semester required; summary-only, no components or mutation. |
| Homeroom report | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED | NOT_TESTED | NOT_TESTED | V2 report detail/revisions/revision-logs; note PATCH and review POST limited to draft/generated, reason required. Finalize/publish is admin-only. |
| Attendance — subject_teacher | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED | NOT_TESTED | NOT_TESTED | Canonical Academy session list/create/detail, roster, record PUT, submit POST. Reopen is not exposed. Unsaved roster edits block submit. |
| Report card — student | IMPLEMENTED | API_CONNECTED | CONTRACT_VERIFIED; clone implementation REPORTED | NOT_TESTED | NOT_TESTED | V2 own published/locked report read and revision logs/snapshots. No report PDF operation in 2.4.0. |
| Admin frontend access | REMOVED/DENIED | N/A | Route/login inspection | NOT_TESTED | NOT_TESTED | Admin is absent from portal login/menu/registered admin routes; Odoo roles/endpoints remain. |

The 13 `/api/v1/attendance/*` operations retain `historical_not_active`/`documentation_only` metadata and are not used. Canonical attendance prefix is `/api/v1/academy/attendance/`. Existing Finance V1 integration remains separate and is not promoted to runtime-verified by this migration.

## 2026-12-04 gradebook/report display audit

| Feature | Role | UI | API | Runtime | UI verification | UAT | Finding |
|---|---|---|---|---|---|---|---|
| Gradebook | student, subject_teacher | IMPLEMENTED | API_CONNECTED | NOT_TESTED in this task | NOT_TESTED | NOT_TESTED | Routes/menu and V2 service match contract. Semester selector uses session-scoped V1 semester references and V2 filter; list/detail display available subject/student/class/year labels. |
| Report cards | student | IMPLEMENTED | API_CONNECTED | NOT_TESTED in this task | NOT_TESTED | NOT_TESTED | V2 session-scoped list/detail remain used; semester selector uses the documented filter; UI displays available student/year labels. |
| Report cards | subject_teacher | IMPLEMENTED read-only summary | API_CONNECTED | NOT_TESTED in this task | NOT_TESTED | NOT_TESTED | V1 summary remains appropriate because V2 report-card GET excludes subject_teacher and legacy DTO provides status-only summary. No teacher runtime evidence found in supplied UAT records. |
| Report/grade evidence | student, homeroom_teacher | Existing dated HTTP evidence only | — | Historical selected GETs 200 | NOT_TESTED | NOT_TESTED | 30-Nov evidence records report list: homeroom 2 rows, student_report 1 row, student_a 0 rows; gradebook list student_report 1 row. Empty student_a response passed as expected. These records do not verify the current live service or frontend rendering. |

Current live staging/browser verification is NOT_TESTED: GET to localhost:8070 and the configured proxy target were not reachable from this environment. The 2.4.0 OpenAPI calls these Phase 2 GETs clone-only/not available on staging, which conflicts with selected 30-Nov HTTP evidence and needs backend deployment/version reconciliation.

## UI redesign and navigation follow-up (2026-12-11)

| Area | Source/UI status | API status | Browser/UAT | Notes |
|---|---|---|---|---|
| Authenticated shell, sidebar, topbar, shared cards/tables | IMPLEMENTED | No API changes | NOT_TESTED | Shared visual rules apply to registered DashboardLayout routes. Sidebar uses role-filtered registered navigation and explicit Vue Router navigation. |
| Student/teacher dashboard layout | IMPLEMENTED | Existing API_CONNECTED calls retained | NOT_TESTED | Dashboard is arranged as responsive reference-style cards. It renders only data from existing session-scoped reads. |
| Finance, schedule, profile, assignment, grades, report, attendance pages | Existing pages retained; shared redesign styles applied | Existing services retained | NOT_TESTED | Page content and loading/error/empty logic were not replaced. Profile shows only session profile fields. |
| E-Library | NOT_ACTIVE | Service/OpenAPI exist; route file is not imported by active module registry | NOT_TESTED | No sidebar link or route activation was added. |
| Announcements, cooperative orders, student class/guardian details | NOT_IMPLEMENTED in active frontend | Not found as supported current self-service dashboard data | NOT_TESTED | No fabricated cards, profile fields, notifications, or actions added. |
## 2026-12-11 — Reference-led layout and independent sidebar accordion

| Area | UI status | API status | Runtime / browser status | Notes |
|---|---|---|---|---|
| Student/teacher dashboard | IMPLEMENTED | API_CONNECTED (existing services) | NOT_TESTED | Content grid now prioritizes the live schedule panel, returned assignment rows, and student fee rows. No fabricated attendance recap, announcements, cooperative orders, or aggregate values were added. |
| Student/teacher/homeroom profile | IMPLEMENTED | API_CONNECTED through authenticated profile state | NOT_TESTED | Profile presentation is split into identity and account panels; only fields already in the authenticated profile are shown. |
| Schedule | IMPLEMENTED | API_CONNECTED (`GET /api/v2/academy/my-schedule`, existing scopes/parameters unchanged) | NOT_TESTED | Week scope renders a calendar grid from returned schedule records; today/semester list rendering remains. |
| Finance payments | IMPLEMENTED | API_CONNECTED (existing paginated payment service) | NOT_TESTED | Payment rows are presented in a responsive, horizontally scrollable transaction table. No payment mutation was introduced. |
| Library | NOT_IMPLEMENTED / inactive | NOT_CONNECTED | NOT_TESTED | Library routes are not imported by the active module registry; no menu or route was enabled. |
| Sidebar accordion | IMPLEMENTED | N/A | SOURCE_VERIFIED; BROWSER NOT_TESTED | Each role-visible group has independent state; route changes open the active group while preserving other group state. |

The five supplied reference images were opened and reviewed. Other active feature pages retain their page-specific templates and shared authenticated design tokens; this task did not claim browser verification or a full redesign of every page.
