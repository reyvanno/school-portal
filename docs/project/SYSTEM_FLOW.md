# System Flow

## Session and authorization

1. User submits the role-appropriate identifier on `src/pages/Login.vue`.
2. `src/services/auth.service.js` uses the shared Axios client and documented Odoo session/CSRF flow.
3. `src/stores/auth.store.js` stores the authenticated backend profile.
4. `src/router/index.js` enforces authentication and role from that profile; navigation visibility is supplementary.
5. Axios 401 handling emits the session-expired event and returns the user to authentication.

The custom login flow has not been verified end-to-end against staging. Do not report a successful frontend login without browser/runtime testing.

## Student flow

Login/profile → dashboard → personal schedule, attendance history/recap, assignment list/detail and own submission/revision, grades/feedback, gradebooks/report cards, and fee bills/detail/payments/receipts. Personal-data endpoints rely on backend session scope; the frontend does not choose ownership with a student ID. Student submission uses the V1 `IntegratedSubmission` contract, which includes answer content. Runtime remains NOT_TESTED; assignment detail and Phase 2 V2 operations are documented as unavailable on staging.

## Subject-teacher flow

Login/profile → dashboard → teaching schedule, scoped assignment list/detail, draft create/edit/publish, submission review and grading/feedback, gradebook manual-component updates, and assigned attendance sessions/detail. Phase 2 V2 writes are backed by OpenAPI and archived backend source but marked unavailable on staging. Attendance updates are limited to records returned by the detail API; an empty detail response provides no roster source.

## API and UI states

Feature pages generally expose loading, error/retry, empty, and populated states, with mutation feedback on the new workflows. A successful HTTP response with an empty collection is a valid empty state. UI/browser and end-to-end UAT remain separate from backend HTTP evidence; new mutations are NOT_TESTED at runtime.

## Assignment, submission, gradebook relationship

`teaching_assignment` scopes the teacher and ties the assignment to class, subject, academic year, and semester. A submission references one assignment, student, and enrollment. Initial student text submission uses the V1 submit operation; a subsequent revision uses the V2 revision operation with a required reason and the backend stores an immutable revision record. Both mutation paths remain runtime NOT_TESTED.

Teacher grading references the submission and verifies the assignment's teaching teacher. The inspected V2 controller obtains the student's enrollment, assignment grading semester, and subject; it creates or finds the corresponding grade record and calls the backend `phase2_recalculate()` method. Assessment policy lines with mean aggregation collect graded submissions for the matching student/class/subject/semester/component and normalize each raw score against that task's max score. Manual components use a separate source type. The frontend only displays returned component/final values and does not calculate the final grade.

On the teacher assignment detail page, status filters operate only on the submission rows returned for that assignment; they are not sent as API parameters. The response contains `student_id` but no student display name, so the UI does not synthesize one. On the student page, the current `revision_number` is shown if returned by the V2 revision response; individual immutable revision entries and reasons cannot be displayed because no read endpoint/schema was found. The dashboard shows today's actual schedule and session profile only; it does not infer task, grading, grade, or fee totals from paginated feature endpoints.

## Known integration boundaries

- The active V2 assignment DTO omits description and attachments. The archived generic V1 assignment serializer includes description, but its source read filtering does not implement the student/teacher scope declared in V1 OpenAPI, so frontend role-scoped reads remain on V2.
- Submission PDF, teacher roster initialization, attendance session completion, grade correction history, and dashboard aggregate endpoints require backend work. Detailed recommendations are in `docs/handoff/BACKEND_REQUIREMENTS.md`.

## Homeroom teacher flow — 2026-12-03

The backend role identifier is `homeroom_teacher`, read from the authenticated profile. The portal menu and route guard do not infer this role from `subject_teacher`; accounts receive the applicable frontend capabilities only when `/api/v1/auth/me` returns that role.

```mermaid
flowchart TD
  U[Authenticated homeroom_teacher] --> H[GET homeroom-assignments]
  H --> D[Class dashboard]
  D --> S[GET scoped students list/detail]
  D --> A[GET homeroom attendance recap]
  D --> T[GET my-schedule view=homeroom]
  D --> G[GET gradebooks]
  D --> R[GET report cards]
  A --> V[Read-only class recap]
  G --> GV[Read-only backend gradebook values]
  R --> RV[Read-only report snapshot/lines]
```

Archived Odoo model `school.homeroom.assignment` is the temporal teacher/class/year ledger. One teacher can hold multiple class assignments; overlapping active/completed assignments for the same class are rejected, so the effective class assignment resolves to one wali at a date. Assignment create/update/archive belongs to school/academic administrators, not portal users. The public DTO omits state and effective dates, so the frontend does not decide whether a historical row is current; schedule and attendance endpoints revalidate the active assignment server-side.

The class student list uses session-scoped V1 students GET/detail; attendance recap uses class/semester IDs and is read-only; gradebook and report views reuse shared V2 services and are read-only for `homeroom_teacher`. V2 report snapshots may show draft/other backend-authorized states to a current homeroom teacher; students remain limited to their published/locked own reports. No report notes, finalization, publication, or attendance mutation is provided to the homeroom role.

Historical sanitized 30-Nov evidence records HTTP 200 for homeroom attendance recap and V2 report-card list. It does not verify Vue UI or login/UAT. The 27-Nov handoff's missing wali credentials predates that later role alias evidence. No matching homeroom student, assignment-list, schedule-view, or gradebook evidence is recorded; those remain NOT_TESTED. OpenAPI still labels selected V2 operations unavailable on staging, a deployment metadata discrepancy.

## Academic grade and report relationships (2026-12-03)

```mermaid
erDiagram
  ACADEMIC_YEAR ||--o{ SEMESTER : contains
  STUDENT ||--o{ ENROLLMENT : enrolls
  SCHOOL_CLASS ||--o{ ENROLLMENT : contains
  ACADEMIC_YEAR ||--o{ ENROLLMENT : scopes
  TEACHER ||--o{ TEACHING_ASSIGNMENT : teaches
  SCHOOL_CLASS ||--o{ TEACHING_ASSIGNMENT : assigned_class
  SUBJECT ||--o{ TEACHING_ASSIGNMENT : assigned_subject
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
  SUBMISSION }o--o{ GRADEBOOK_LINE : contributes_by_policy_aggregation
  REPORT_CARD ||--o{ REPORT_LINE : snapshots
  GRADEBOOK ||--o{ REPORT_LINE : source_grade
  ENROLLMENT ||--o{ REPORT_CARD : student_scope
  SEMESTER ||--o{ REPORT_CARD : period
  REPORT_CARD ||--o{ REPORT_SNAPSHOT : immutable_publication
```

Submission-to-gradebook line is a calculation relationship, not one submission equal to one component row. The backend selects matching graded submissions for a `mean` policy line, normalizes them against configured policy maximum and recalculates. Manual policy lines are updated separately through audited gradebook PATCH. Components and policies are configured by academic administrators; subject teachers can edit only eligible existing manual values.

### Teacher report workflow boundary

Subject teachers can read a scoped V1 report-card summary (student ID, semester, publication status/time). It contains no grade lines. V2 report reads with grade lines exclude `subject_teacher`; V1 and V2 finalization/publication/revision mutations are admin-only. The frontend exposes a read-only teacher report summary and does not present it as grade review or publishing.

Student gradebook/report views use session-scoped V2 responses. The inspected backend source limits student gradebook visibility to cases with a published/locked report and report visibility to the student's own published/locked report. V2 operations remain marked unavailable on staging in active OpenAPI; historical HTTP evidence is endpoint/role-specific and does not establish browser UAT.

## Contract migration 2.4.0 — 2026-12-04

- Student/teacher assignments and submissions use V2 learning-assignment contracts. Student text submission is GET/PUT own-submission; text revision is POST revisions with required reason; file upload/history/download use the separate private V2 file routes. Download is available only when returned scan status is `clean`.
- Teacher attendance session flow is schedule occurrence -> create session -> read roster -> PUT marked records -> POST submit only after all roster statuses are saved. Unmarked rows remain null; no absent default. Reopen remains Academy-admin-only.
- Homeroom flow is authenticated assignment -> class-scoped students/enrollment -> attendance recap and schedule -> required-semester gradebook summary -> report detail, revisions/revision logs, note PATCH, and review POST. Homeroom has no attendance/grade writes and cannot finalize/publish reports.
- Dashboard metrics are limited to server totals or complete response metadata. No values are synthesized from partial pagination.
- The candidate 2.4.0 was clone-tested according to the handoff but is not evidenced as deployed to staging. Vue/browser and runtime status remains NOT_TESTED.

## Teacher grade entry — 2026-12-04

The teacher grade list uses the semester selector and the logged-in teacher's paginated teaching assignments as optional contract filters. A permitted gradebook detail can update only an existing manual component while the gradebook is `draft`; submission-derived components continue through assignment grading. The frontend sends the required audit reason and waits for the returned gradebook before showing the saved score. Odoo owns policy limits and final-score calculation.
