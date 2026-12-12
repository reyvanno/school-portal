# API Integration Map

## Contract audit addendum — 2026-12-12

- `GET /api/v1/academy/students/{id}` and `/teachers/{id}` are used by ProfilePage with authenticated-profile identifiers internally. Current DTOs omit profile photos and much of the requested personal/contact data.
- `GET /api/v2/academy/my-schedule` has only `today|week|semester` scopes and no academic-year filter. Admin-only schedule-slot listing is not a replacement for a personal student/teacher schedule.
- Student-only `GET /api/v1/academy/attendance/my` returns records without date, slot/time, class, subject or teacher labels; the student role is not listed for session detail.
- `GET /api/v2/academy/learning-assignments` plus own-submission GET are used to display actual submission state for visible student tasks. Assignment DTO has no teacher label, task-level attachment/link or task-specific upload constraints.
- Multipart submission files are separate from teacher task attachments. The frontend uses formats/standard limits from the checked-in integration handoff; effective server config, scanner and runtime are NOT_TESTED.
- Attendance list supports `open|submitted`, date and teaching assignment, but not `slot_id` or authoritative teaching-completion state. Counts distinguish only attendance recording progress.
- Gradebook supports GET/detail and PATCH existing manual components; no grade-component create/delete, teacher attribution label or regrade route is documented.
- No runtime/API requests were performed for this addendum. Relevant V2 operations remain deployment-unverified.

The Academy OpenAPI and handoff are technical references, not proof of runtime availability. The 30-Nov evidence is in `docs/uat/http-evidence.json`; prior Academy staging evidence is `docs/api/academy/evidence/academy-frontend-staging-http-evidence-20261127.json`. The 4-Dec audit attempted unauthenticated GETs against localhost:8070 and the configured proxy target; neither was reachable from this environment. Browser UAT remains `NOT_TESTED`.

| Area | Frontend API | Current use | Runtime evidence |
|---|---|---|---|
| Authentication | `/api/v1/auth/` | Self-profile, login, logout via shared Axios/session store; profile UI displays `student_id` or `teacher_id` only when returned by session profile | Sanitized 30-Nov evidence reports `/api/v1/auth/me` 200 for 8/8 aliases. Login/logout UI and session-expiry browser behavior remain NOT_TESTED |
| Dashboard/schedule | `GET /api/v2/academy/my-schedule` | `scope=today` dashboard and today/week/semester schedule page | 30-Nov evidence proves selected `scope=week` requests for student/subject-teacher; dashboard `today` remains unverified |
| Dashboard tasks | `GET /api/v2/academy/learning-assignments?page=1&per_page=5` | Dashboard preview uses the existing session-scoped learning-assignment service; renders only returned rows and links to existing detail routes | OpenAPI 2.4.0 declares student/subject_teacher assigned scope but says clone-tested/not staged. Older 30-Nov list evidence is historical and deployment status conflicts; this dashboard query NOT_TESTED |
| Dashboard student bills | `GET /api/v1/academy/fees/bills?page=1&per_page=3` | Student-only recent bill preview uses existing self-scoped finance service; no totals are derived | Selected historical bills GET evidence exists; this dashboard query and current deployment NOT_TESTED. Teacher does not call this endpoint |
| Dashboard teacher attendance | `GET /api/v1/academy/attendance/sessions?date={Asia/Jakarta date}&page=1&per_page=5` | Teacher dashboard shows the endpoint's `meta.total` for that date; it does not infer a count from the returned page rows | Historical list GET evidence is role-specific; this dashboard query remains NOT_TESTED |
| Announcements/events | No public endpoint found in canonical OpenAPI or frontend services | No dashboard feed is shown; lobby copy is static service description only | NOT_IMPLEMENTED; backend contract availability NOT_VERIFIED |
| Student attendance | `GET /api/v1/academy/attendance/my`, `/my/recap`; semesters reference | Personal history and recap | Older handoff documents 200; review evidence per operation before treating as current complete coverage |
| Teacher attendance | `GET /api/v2/academy/my-schedule`; `GET/POST /api/v1/academy/attendance/sessions`; `GET /api/v1/academy/attendance/sessions/{session_id}`; `GET /api/v1/academy/attendance/sessions/{session_id}/students`; `PUT /api/v1/academy/attendance/sessions/{session_id}/records`; `POST /api/v1/academy/attendance/sessions/{session_id}/submit` | Read own sessions, retrieve eligible roster (null status means unmarked), update returned records, submit only complete session; reopen is restricted to Academy admin | Historical list GET evidence is 200 for teacher test accounts. Teacher detail/runtime mutations are NOT_TESTED. Older notes claiming no active roster/submit route are superseded by canonical OpenAPI 2.4.0 and current service. No automatic absent status |
| Assignment management | V2 list/detail/create/patch/publish under `/api/v2/academy/learning-assignments`; teaching assignment options from `GET /api/v2/academy/teaching-assignments` | Student/teacher list/detail; teacher create draft, update draft, publish | List GET verified 30-Nov. Phase2 detail and mutations are marked clone-tested, not available on staging |
| Student submissions | `GET /api/v1/academy/assignments/{assignment_id}/my-submission`; `POST /api/v1/academy/assignments/{assignment_id}/submit` | Read/write own content; backend derives student identity from session | Contract/source defines ownership, max content, graded-state restrictions, and response with content. Mutation is not runtime tested |
| Teacher submissions/grading | V1 scoped submissions GET; `POST /api/v2/academy/submissions/{submission_id}/grade` | Read submitted content through V1; write score/feedback through V2 | V1 GET role/data-scope is documented and source-backed; V2 grade operation clone-tested/not staged. No runtime mutation evidence |
| Grades/report cards | V2 gradebook/report-card GETs; `PATCH /api/v2/academy/gradebooks/{gradebook_id}/components` | Read gradebooks/report cards; teacher can update manual component only for permitted draft gradebook and with a reason | Selected student/homeroom GET cases have 30-Nov staging HTTP 200 evidence; PATCH is NOT_TESTED. Active OpenAPI labels Phase 2 clone-tested/not available on staging, conflicting with those dated read-only HTTP results. Gradebook list permits year/semester/class/subject/teaching-assignment/student/state/search filters; gradebook labels are optional fields. No PDF route is present |
| Student finance | `/api/v1/academy/fees/bills`, `/payments`, `/receipts` | Read-only itemized bills, bill detail, payments and receipt information; intentionally separate from legacy SPP ledger | Bills has a 30-Nov HTTP 200 example; payment/receipt routes lack matched evidence in current 30-Nov file. Receipt contract returns JSON details; no PDF operation was found |
| Student attendance history | `GET /api/v1/academy/attendance/my`, `GET /api/v1/academy/attendance/my/recap` | Personal history and semester recap | List schema does not include session date, subject, or class labels; page can safely identify records by session ID/status/reason. Do not infer these labels from another endpoint without a documented join contract |

## Academic grades and report cards — contract audit (2026-12-03)

The diagrams and operation audit use the active Academy OpenAPI and the archived 30-Nov backend source ZIP. OpenAPI Phase 2 entries marked clone-only/unavailable on staging are not runtime proof. No request or mutation was sent for this task.

### Data relationships verified in archived source

```mermaid
erDiagram
  ACADEMIC_YEAR ||--o{ SEMESTER : contains
  ACADEMIC_YEAR ||--o{ ENROLLMENT : scopes
  STUDENT ||--o{ ENROLLMENT : enrolls
  SCHOOL_CLASS ||--o{ ENROLLMENT : contains
  TEACHER ||--o{ TEACHING_ASSIGNMENT : teaches
  SCHOOL_CLASS ||--o{ TEACHING_ASSIGNMENT : assigned_class
  SUBJECT ||--o{ TEACHING_ASSIGNMENT : assigned_subject
  SEMESTER ||--o{ TEACHING_ASSIGNMENT : period
  TEACHING_ASSIGNMENT ||--o{ LEARNING_ASSIGNMENT : owns
  LEARNING_ASSIGNMENT ||--o{ SUBMISSION : receives
  STUDENT ||--o{ SUBMISSION : submits
  ENROLLMENT ||--o{ SUBMISSION : scopes
  ACADEMIC_YEAR ||--o{ ASSESSMENT_POLICY : configures
  SEMESTER ||--o{ ASSESSMENT_POLICY : period
  SUBJECT ||--o{ ASSESSMENT_POLICY : subject
  ASSESSMENT_POLICY ||--|{ POLICY_LINE : defines
  ASSESSMENT_COMPONENT ||--o{ POLICY_LINE : configured_component
  ENROLLMENT ||--o{ GRADEBOOK : student_scope
  SEMESTER ||--o{ GRADEBOOK : period
  SUBJECT ||--o{ GRADEBOOK : subject
  ASSESSMENT_POLICY ||--o{ GRADEBOOK : calculates
  GRADEBOOK ||--o{ GRADEBOOK_LINE : contains
  POLICY_LINE ||--o{ GRADEBOOK_LINE : maps_component
  ASSESSMENT_COMPONENT ||--o{ GRADEBOOK_LINE : labels_component
  REPORT_CARD ||--o{ REPORT_LINE : snapshots
  GRADEBOOK ||--o{ REPORT_LINE : source_grade
  ENROLLMENT ||--o{ REPORT_CARD : student_scope
  SEMESTER ||--o{ REPORT_CARD : period
  REPORT_CARD ||--o{ REPORT_SNAPSHOT : immutable_publication
```

`SUBMISSION` is not itself a gradebook row. The V2 grading controller checks the submission's assignment/teaching assignment and student enrollment, writes the submission grade, finds/creates the matching `school.grade` for enrollment + semester + subject, and invokes backend recalculation. Policy lines with `aggregation=mean` read matching graded submissions by assignment component; `aggregation=manual` is entered on an existing gradebook component. The frontend does not calculate final scores. Report lines snapshot gradebook values; publication creates immutable snapshot records.

### Operation inventory

| Method and endpoint | Request / response | Roles and scope | Validation/source behavior | OpenAPI and runtime |
|---|---|---|---|---|
| GET `/api/v2/academy/gradebooks` | Query `page`, `per_page`; `Phase2Gradebook[]` + meta | student own (source requires published/locked report), subject_teacher assigned teaching load, homeroom/admin roles also documented | Session derives user; no class/year/semester query filters. DTO has enrollment/semester/subject and component IDs, score/weight/source, final_score/status; no student/subject/component labels or component max | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; Phase2 marked unavailable on staging, while dated evidence includes selected GETs (admin 200, teacher 200 empty, student/homeroom selected). Detail and frontend NOT_TESTED |
| GET `/api/v2/academy/gradebooks/{gradebook_id}` | Path gradebook ID; `Phase2Gradebook` | student own visible grade; subject_teacher assigned teaching load | Backend rechecks visibility and returns not found outside scope | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; NOT_TESTED by this frontend |
| PATCH `/api/v2/academy/gradebooks/{gradebook_id}/components` | JSON `{component_id, raw_score >= 0, reason}`; updated `Phase2Gradebook`; CSRF | subject_teacher assigned load; academic/system admin | Backend accepts only existing manual policy component; gradebook draft except official admin correction; raw score must be inside active policy `score_min..score_max`; writes immutable change log and recalculates backend | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; clone-only/unavailable staging, NOT_TESTED |
| GET `/api/v2/academy/assessment-policies` | Query `page`, `per_page`; policy list + meta | subject_teacher and admin roles per OpenAPI; assigned scope | Policy contains year, semester, subject, score min/max, pass score, lines with component ID/category/weight/aggregation | CONTRACT_CONFIRMED; clone-only/unavailable staging; frontend NOT_CONNECTED |
| POST `/api/v2/academy/assessment-policies` | JSON year/semester/subject/optional major/score scale/pass score/rounding/lines; `Phase2AssessmentPolicy`; CSRF | academic_admin, system_admin only | Weights total 100 for active configuration, score scale 0–100, semester/year and component subject must match; active/history policies immutable; no PATCH/DELETE contract | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; clone-only/unavailable staging. Not a teacher CRUD API |
| GET `/api/v2/academy/report-cards` and `/{report_id}` | Pagination or report ID; `Phase2ReportCard` with lines, snapshot marker, publication time | student (own published/locked), homeroom teacher/admin; subject_teacher is not listed | Student scope checked by backend; report includes subject_id/final_score/passing_score/predicate only | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; OpenAPI phase2 says unavailable staging; dated evidence has selected student/homeroom/admin HTTP 200, not subject_teacher |
| POST `/api/v2/academy/report-cards/{id}/finalize`, `/publish`, `/revisions` | Finalize/publish empty JSON; revision `{reason}`; updated `Phase2ReportCard`; CSRF | academic_admin/system_admin only | Backend verifies gradebooks/policies complete; publication creates immutable snapshots; revision is an audited admin flow | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; NOT_TESTED/unavailable staging. No subject-teacher mutation |
| GET `/api/v1/academy/report-cards` and `/{id}` | Query page/per_page/search or ID; legacy `ReportCard {id,student_id,semester_id,status,published_at}` | subject_teacher and student documented; teacher source scope is allowed teacher + visible class; student source has no self-domain | Read-only data is a summary only; no subject grade lines. V1 publish POST is admin-only. Student frontend continues using V2 | CONTRACT_CONFIRMED with student SOURCE/API scope discrepancy; teacher read SOURCE_CONFIRMED; no role-matched teacher HTTP evidence, NOT_TESTED |
| POST `/api/v1/academy/report-cards/{id}/publish` | Empty JSON; legacy summary response; CSRF | system_admin, academic_admin only | Calls legacy `action_publish`; no teacher publish | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; no mutation evidence |
| GET `/api/v1/academy/grades` | Pagination/search; `Grade[]` maps to assignment submission rows | student and subject_teacher documented | Student source filters graded + published/closed assignments. Teacher `_read_scope('grades')` returns no assignment filter in archived source despite OpenAPI `x-data-scope`; unsafe for teacher list | CONTRACT_CONFIRMED with SOURCE/API discrepancy; do not connect to teacher UI. Runtime role evidence does not resolve scope |
| POST/PATCH `/api/v1/academy/grades[/{id}]` | POST `{student_id,assignment_id,score}`; PATCH `{score}`; legacy Grade maps to submission | teacher and admin roles documented; source mutation checks assigned teacher | This legacy resource creates/updates a graded submission, not a gradebook policy component. The existing V2 grading route already performs gradebook integration; avoid a parallel UI path that could duplicate or bypass workflow | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; mutations NOT_TESTED and not used |

### Frontend status and limits

- Teacher existing gradebook detail updates only pre-existing `manual` components using V2 PATCH. Submission components are read-only in this page and are updated through task grading; the backend recalculates the gradebook. Component definitions/policy are not teacher-editable.
- Student gradebook list/detail uses the V2 own-scope routes; student has no edit controls. API has no year/semester filter parameters, no subject/teacher labels and no component maximum in the DTO. Exact active policy bounds are enforced by backend; frontend can only check the source-wide 0–100 score range.
- A subject-teacher report list/detail was added through the V1 read summary because V1 contract/source allow teacher-scoped reads. It cannot show grade lines, and it has no filters for class/year/semester. No report publish/finalize/revise button is exposed to this role.
- Student report pages use V2, whose source limits the student to their own published/locked reports. No PDF route exists.
- No assessment component create/update/delete, report-line editing, teacher report finalization/publication, teacher report revision, or PDF operation is wired or claimed.

No frontend request is sent by this document/audit. Do not pass student or teacher identity IDs for personal/assigned scope unless an active contract explicitly requires it.

### 2026-12-03 submission visibility and dashboard scope

- Teacher submission response `IntegratedSubmission` contains `student_id`, `submission_date`, state, text, score, max_score, and teacher_feedback. It does not contain a student name or other display identity. The teacher page uses the returned ID as-is and does not derive a name. Filtering by awaiting-grade/graded/pending is local to the response for the selected assignment; the GET contract has no filter parameters or pagination metadata.
- Student V2 revision POST accepts `{content, reason}` and returns `Phase2Submission`, including `revision_number`; no GET route/schema was found to retrieve historical revision content, reasons, or timestamps. UI exposes the returned current count only. Full history requires a backend read contract.
- Dashboard reads only `/api/v2/academy/my-schedule?scope=today` and the authenticated profile. No active scoped aggregate supports assignment completion, pending grading, grade summary, or unpaid fee totals. Frontend intentionally omits those counts rather than deriving totals from paginated/incomplete reads.

## 2026-12-02 task workflow contract update

| Operation | Contract used | Request/response mapping | Status |
|---|---|---|---|
| Create/update/publish assignment | V2 `/api/v2/academy/learning-assignments` (`POST`, `PATCH`, `POST .../{id}/publish`) | JSON permits teaching_assignment_id, title, due_at and optional semester_id; response `Phase2LearningAssignment` has no description or attachment | Frontend API_CONNECTED; V2 is marked unavailable on staging; runtime NOT_TESTED |
| Read/initial submit own work | V1 `/api/v1/academy/assignments/{id}/my-submission` (`GET`) and `/submit` (`POST`) | JSON `{content}` only, 1–20,000 chars; response `IntegratedSubmission` contains submission_content/state/score/max_score/teacher_feedback | API_CONNECTED; runtime mutation NOT_TESTED; PDF blocked |
| Revise own work | V2 `/api/v2/academy/submissions/{submission_id}/revisions` (`POST`) | JSON `{content, reason}`; both required non-empty strings; response `Phase2Submission`; source records immutable revision and checks session owner | API_CONNECTED; NOT_TESTED (Phase 2 unavailable on staging) |
| Review and grade | V1 `/api/v1/academy/assignments/{id}/submissions` (`GET`); V2 `/api/v2/academy/submissions/{submission_id}/grade` (`POST`) | Grade JSON `{score, feedback}`; V2 response `Phase2Submission`; teacher scope and state transition enforced by backend source | API_CONNECTED; V2 runtime NOT_TESTED |

### Contract gaps for this workflow

- PDF submission is not supported by the active V1 request schema: no multipart, base64, attachment property or upload path exists. Do not expose a fake file upload control.
- Active V2 learning-assignment schemas omit description and task file attachments. The V1 generic assignment collection/detail route and serializer do exist in archived source and include description; however, its `_read_scope` does not scope assignments to a student's classes or a teacher's teaching assignments, contrary to V1 OpenAPI `x-data-scope`. Do not switch scoped frontend reads to that route until the backend fixes and verifies its authorization scope. V2 remains the scoped frontend route but does not expose description.
- `IntegratedSubmission.max_score` can be null before grading. Frontend validates nonnegative numeric score and delegates the assignment-specific upper bound to backend; feedback has no maximum length in the inspected schema.
- Backend source allows first grading of submitted/late only and rejects graded submissions. No regrade/reopen operation was found.
- Historical 30-Nov evidence does not verify these current mutations, PDF behavior, or browser UI. All remain `NOT_TESTED` at runtime/UAT.

## Contract cautions

- V1 and V2 are both active; choose per endpoint contract.
- `docs/api/candidates/openapi-uat-combined-20261130.yaml` is a candidate, not automatically canonical.
- OpenAPI definitions do not establish deployment/runtime status.
- The archived 30-Nov attendance serializer includes required session metadata in OpenAPI and adds `records` for detail; direct runtime detail response remains unverified.
- Phase2 V2 assignment/detail/create/update/publish, submission summary, grading, gradebook-component, and report-card operations are described by active OpenAPI and archived source as implemented on a clone but not available on staging. Frontend integrations are present and remain NOT_TESTED at runtime.
- **Documentation/runtime discrepancy:** The 30-Nov evidence records HTTP 200 for `GET /api/v2/academy/gradebooks` (`student_report`, one item) and `GET /api/v2/academy/report-cards` (selected `student_report`, `homeroom_teacher`, and empty `student_a` cases), while active OpenAPI descriptions for these Phase 2 reads say not available on staging. Preserve this as endpoint/role-specific evidence and ask backend to reconcile deployment metadata; do not extrapolate to other roles, detail routes, mutations, or current availability.
- V1 submission APIs have a distinct `IntegratedSubmission` contract that returns `submission_content`; it is used for student own submission and teacher review. V2 submissions are a different summary schema and do not contain submission content.
- No assignment cancel/archive, report-card PDF, teacher attendance roster, or attendance-session submit route is implemented based on the active path/source evidence checked for this task.
- Student text revisions now use the explicit V2 `POST /api/v2/academy/submissions/{submission_id}/revisions` contract with required non-empty `content` and `reason`. Source checks the session student is the submission owner and records an immutable revision; staging remains NOT_TESTED.
- Gradebook linkage in inspected source: grading loads the submission's enrollment, assignment semester and subject; creates/locates the matching grade record, then calls `phase2_recalculate()`. Assessment-policy lines with `aggregation=mean` aggregate graded submissions for the matching class/subject/semester/component/student, normalized by assignment max score. Manual components use a distinct source type. The frontend does not calculate the final grade.

## Homeroom teacher read integration — 2026-12-03

| Method / endpoint | Request and response | Role and source scope | Evidence/status |
|---|---|---|---|
| GET `/api/v1/academy/homeroom-assignments` | `page`, `per_page`, optional `search`; `HomeroomAssignment[]` + `PageMeta` (`id`, `teacher_id`, `class_id`, `academic_year_id`, `active`) | `homeroom_teacher` allowed. Odoo temporal model controls assignment history; DTO omits state/dates/class labels | CONTRACT_CONFIRMED; SOURCE model confirmed; no matched staging evidence; NOT_TESTED |
| GET `/api/v1/academy/students` | `page`, `per_page`, name-only `search`; `Student[]` + `PageMeta` | `homeroom_teacher`; OpenAPI declares homeroom-class scope; frontend sends no ownership ID | CONTRACT_CONFIRMED; no matching homeroom evidence; NOT_TESTED |
| GET `/api/v1/academy/students/{id}` | Path student ID; `Student` DTO | `homeroom_teacher`, backend rechecks record scope. Read-only UI | CONTRACT_CONFIRMED; NOT_TESTED for homeroom |
| GET `/api/v1/academy/semesters` | Pagination; `Semester[]` (`id`, `academic_year_id`, `name`, dates, is_active) | `homeroom_teacher`; used to select semester matching assignment year | CONTRACT_CONFIRMED; NOT_TESTED for homeroom |
| GET `/api/v1/academy/attendance/homeroom/recap` | Required `class_id`, `semester_id`; class/year date range + student recap counts | `homeroom_teacher`; archived source requires active assignment today, matching year and valid period. GET only | CONTRACT_CONFIRMED, SOURCE_CONFIRMED, historical RUNTIME_VERIFIED 200 in sanitized 30-Nov evidence; Vue NOT_TESTED |
| GET `/api/v2/academy/my-schedule` | `view=homeroom`, `class_id`, supported scope/date; `ScheduleOccurrenceV2[]` | `homeroom_teacher`; archived `_home` checks active class assignment and date | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; no matching homeroom schedule evidence; NOT_TESTED |
| GET `/api/v2/academy/gradebooks[/{id}]` | Pagination/detail; `Phase2Gradebook` contains enrollment_id, semester_id, subject_id, final_score/components | Homeroom role listed; source `_grade_visible` allows current homeroom class, read-only summary | CONTRACT_CONFIRMED, SOURCE_CONFIRMED; no matching homeroom gradebook evidence; OpenAPI says clone-only/not on staging; NOT_TESTED/BLOCKED deployment |
| GET `/api/v2/academy/report-cards[/{id}]` | Pagination/detail; `Phase2ReportCard` lines contain subject_id, final_score, passing_score, predicate | Homeroom role listed; source `_report_visible` permits current assigned class. Frontend read-only | CONTRACT_CONFIRMED, SOURCE_CONFIRMED, historical sanitized homeroom GET 200 (30-Nov); OpenAPI says clone-only/not on staging, documentation/runtime discrepancy; UI NOT_TESTED |

No homeroom POST/PATCH/PUT/DELETE is used. This role has no defined attendance write, component-grade update, report note, finalize, publish, revision, or PDF operation. Only attendance/schedule requests send `class_id`, required by contract; backend validates it against current session assignments.

**Source scope caution:** Archived V1 generic `class-enrollments` and `grades` controllers rely on `_read_scope`; the inspected `_read_scope` does not add a homeroom class domain for those resources. Do not join gradebook enrollment IDs to a generic enrollment list or use generic grades for homeroom monitoring until backend source scope is corrected and role-tested. Student display names and academic labels are therefore omitted from gradebook cards.

## Academy canonical 2.4.0 migration — 2026-12-04

| Operation | Frontend service/page | Contract, method and scope | Status |
|---|---|---|---|
| `/api/v2/academy/learning-assignments` | `assignments.service.js`, Assignments/AssignmentDetail | GET list; POST draft; GET detail; PATCH draft; DELETE eligible draft; POST publish. Session role and teaching-assignment scope. CSRF on mutations. | CONTRACT_VERIFIED, API_CONNECTED; clone claimed, staging/runtime NOT_TESTED |
| `/api/v2/academy/learning-assignments/{id}/my-submission` | assignments service/detail | Student GET/PUT JSON text submission, self scope; PUT carries `content`, optional `revision_reason`, CSRF. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v2/academy/submissions/{id}/revisions` | assignments service/detail | Student POST `{content,reason}`, CSRF, immutable revision workflow. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v2/academy/assignments/{id}/my-submission/files` | assignments service/detail | Student GET history and POST multipart repeated `files`; `content`/`reason` optional; `csrf_token` required. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v2/academy/submissions/{id}/files` and `.../revisions/{revision_id}/files/{attachment_id}` | assignments service/detail | GET authorized student/subject_teacher file history and private binary download; server scope; download clean-only. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v2/academy/learning-assignments/{id}/submissions`, `/api/v2/academy/submissions/{id}/grade` | assignments service/detail | Teacher GET scoped list and POST `{score,feedback}` with CSRF; server determines gradebook recalculation. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v2/academy/assessment-components` | assignments service/pages | Teacher GET scoped catalog by subject; no component CRUD is granted to teacher. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v2/academy/gradebooks[/{id}]`, `.../{id}/components` | grades service/pages | GET list/detail; teacher PATCH manual component `{component_id,raw_score,reason}` with CSRF; student read-only. Backend applies policy range. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v2/academy/gradebook-monitoring` | grades service, HomeroomGradesPage | GET `semester_id` required plus scoped filters; homeroom receives summary-only status/score. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v2/academy/report-cards[/{id}]`, `/revisions`, `/revision-logs` | grades service/pages | GET list/detail/snapshots/logs; student self published scope, homeroom assigned scope; teacher uses V1 read-only summary. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v2/academy/report-cards/{id}/homeroom-note`, `/review` | grades service/HomeroomReportDetail | PATCH `{note,reason}` and POST `{reason}`; homeroom assigned report, CSRF, draft/generated only. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v1/academy/attendance/*` | attendance service/pages | Canonical Academy sessions/records plus students roster, submit. Teacher writes are session-assignment scoped; homeroom recap is read-only; reopen is Academy-admin-only and unexposed. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |
| `/api/v1/academy/students`, `/class-enrollments`, `/homeroom-assignments` | homeroom service/pages | GET only; class/year filters and backend homeroom scope; no master-data mutation. | CONTRACT_VERIFIED, API_CONNECTED; NOT_TESTED |

`/api/v1/attendance/*` legacy operations are historical and must not be called. Existing V1 auth, schedule/resource endpoints and student finance remain on their documented versions; do not globally migrate every `/api/v1` path. Candidate clone test reports do not establish staging deployment. This task sent only unauthenticated GET checks for staging reachability; no credentialed request or mutation was sent.

## 2026-12-04 gradebook/report audit addendum

| Operation | Frontend path | Contract and mapping | Current task verification |
|---|---|---|---|
| GET gradebook list/detail | `grades.service.js` → `/api/v2/academy/gradebooks[/{gradebook_id}]` | Query supports pagination, academic year, semester, class, subject, teaching assignment, student, state, and search. Service now preserves validated documented list filters. Response validation matches required `Phase2Gradebook`/`Phase2GradeComponent`; zero versus unset uses nullable score and `score_is_set`. | Contract/source inspected; runtime NOT_TESTED now. |
| GET student/homeroom report list/detail | `grades.service.js` → `/api/v2/academy/report-cards[/{report_id}]` | V2 list filters are validated and forwarded. Student scope derives from session and V2 contract limits student reports to published/locked records. Response maps Phase2ReportCard lines and nullable scores. | Contract/source inspected; runtime NOT_TESTED now. |
| GET subject-teacher report summary | `grades.service.js` → `/api/v1/academy/report-cards[/{id}]` | Retained V1 because active V2 `x-roles` excludes subject_teacher. V1 response is a summary (`student_id`, `semester_id`, `status`, `published_at`); no detailed grade lines or mutations. | Contract/source inspected; no matching role-specific HTTP evidence; NOT_TESTED. |
| GET semester choices | shared `academic-reference.service.js` → `/api/v1/academy/semesters` | Session-scoped role access; paginated reference rows with `id`, `academic_year_id`, `name`, and optional date/active metadata. Shared by grade/report selectors, homeroom, and student attendance. | Contract/source inspected; current runtime NOT_TESTED. |

Dated evidence `docs/uat/http-evidence.json` records HTTP 200 for homeroom report list (2 rows), one report-owning student (1 row), another student account (0 rows; expected empty), and gradebook for the report-owning student (1 row). These are historical backend HTTP observations, not current live verification or Vue UI proof. OpenAPI 2.4.0 labels the V2 Phase 2 report/gradebook operations unavailable on staging, so deployment/version mismatch remains an explicit backend discrepancy. The current port 8070 and configured proxy target were unreachable from this task environment.

### Teacher grade management follow-up — 2026-12-04

- Gradebook list now exposes the documented semester and `teaching_assignment_id` filters and generic `search` for `subject_teacher`. Assignment options use paginated `GET /api/v2/academy/teaching-assignments` under backend `assigned` scope; frontend does not supply a teacher identity to establish access.
- Manual grade updates still use `PATCH /api/v2/academy/gradebooks/{gradebook_id}/components` with `{ component_id, raw_score, reason }`, shared CSRF handling, and only existing manual components while the returned gradebook state is `draft`. Backend policy validates the maximum; final scores remain backend-owned.
- Current staging credentials were absent from this process; no authentication or request was attempted. Code is contract/source-based; current runtime, UI, and UAT are NOT_TESTED. Candidate OpenAPI status versus historical HTTP evidence remains a deployment discrepancy.
