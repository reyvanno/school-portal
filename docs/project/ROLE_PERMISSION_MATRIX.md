# Role Permission Matrix

| Capability | Student | Subject teacher | Active frontend policy |
|---|---|---|---|
| Own profile/dashboard | Read own | Read own | Role profile from authenticated backend session |
| Schedule | Read own | Read assigned teaching schedule | Route/menu filtered by authenticated role; backend remains authoritative |
| Attendance | Read own history/recap | Read assigned sessions; edit returned records in open assigned sessions | Student remains read-only. Teacher PUT uses student IDs already returned by backend session detail; backend validates enrollment. No roster is fabricated |
| Assignments | Read assigned/published work; submit/revise own work while not graded | Read assigned work; create/update draft, publish, review own submissions, grade and feedback | Assignment/session/ownership scope enforced by backend. V2 Phase2 writes are contract/source-backed but NOT runtime verified |
| Gradebook/report cards | Read own | Read permitted teaching scope; update manual component only on draft gradebook, with audit reason | Gradebook component PATCH remains subject to backend assignment/policy/status/range checks; report cards remain read-only |
| School fees | Read own bills/payments/receipts | No current scope | Student-only routes |
| Admin/master data/account provisioning | No | No | Excluded from active scope |
| Library/cooperative/homeroom | No | No | Excluded from active scope |

These are business responsibilities from final project requirements. Endpoint permissions must follow the active API contract. A mismatch is an integration gap; frontend role checks cannot grant API access. Router guards, not menu visibility alone, enforce frontend route roles.

## Task workflow clarification (2026-12-02)

- Subject teachers may grade only returned submissions in their assigned teaching scope; the backend source checks assignment ownership and accepts only submitted/late states. Already graded submissions remain read-only in the UI.
- Submission status filtering is presentation-only on the assignment-scoped response. Student identity is limited to the backend-provided `student_id`; the response has no display name, and the UI does not infer one.
- Students can read only their session-scoped own-submission result; initial text submission uses V1 and subsequent text revisions use the V2 owner-scoped revision route with required reason. The active request contracts have no PDF upload representation, so no file upload is offered.
- Revision submission returns a current revision number but no revision-history read contract; frontend display is limited to the returned counter and does not expose or invent past reasons/content.
- Teacher create/edit/publish UI uses the V2 learning-assignment contract, which omits description and attachment fields. The V1 generic route exists and has a description field, but archived source does not enforce the assignment scope declared in the V1 OpenAPI for reads; frontend does not use it for role-scoped lists/details.
- Toasts communicate action outcomes only after the action result; role checks and backend authorization remain unchanged. UI and access behavior have not been browser-tested.
- Backend V1 generic assignment reads currently lack the student-class/teacher-load filters promised by OpenAPI; frontend does not use that route for scoped assignment reads. This is an integration gap, not a frontend permission change.

## Verification status

Static route/menu policy was inspected; role-specific browser navigation, direct-URL denial, cross-user isolation through the UI, and 401/403/session-expired behavior are `NOT_TESTED` in the current audit. The 30-Nov evidence contains sanitized backend role outcomes (31/31 expected statuses, including 403/404), but it does not verify Vue guards or current frontend behavior.

## Academic grades and reports role clarification (2026-12-03)

| Capability | Student | Subject teacher | Active frontend/API policy |
|---|---|---|---|
| Read gradebook | V2 session-scoped own visible gradebooks; source requires a published/locked report | V2 gradebooks for assigned teaching load | Frontend does not send enrollment/student IDs. Backend is authoritative for visibility. Gradebook DTO is identifier-based and no academic-period filter is defined |
| Change a manual gradebook component | No | Existing manual component only, while gradebook is draft | V2 PATCH requires component_id, raw_score and audit reason; backend validates policy range, component type, status and teaching assignment, then recalculates |
| Manage assessment components/policy | No | No teacher create/edit/delete in active API | Policy GET lists subject_teacher, but POST is academic_admin/system_admin only. No update/delete or direct assessment-component endpoint |
| Read report cards | Own published/locked reports through V2 | Read-only V1 report summary scoped by backend to teacher/class | V1 teacher DTO includes only student_id, semester, draft/published status and published_at; no grade lines. V2 detail does not include subject_teacher role |
| Finalize/publish/revise report | No | No | V1 publish and V2 finalize/publish/revision are admin-only. Frontend exposes no mutation to student or subject_teacher |

The legacy V1 `/api/v1/academy/grades` resource is not used for subject-teacher gradebook UI: archived source does not apply the assigned-teacher read scope promised by OpenAPI. It maps to assignment submission rows rather than gradebook components. Student report reads also stay on V2 because the inspected V1 source does not enforce self-only report-card reads.

## Homeroom and portal-admin access update — 2026-12-03

| Capability | Student | Subject teacher | Homeroom teacher | Admin role in portal |
|---|---|---|---|---|
| Dashboard/profile | Own session/profile | Own session/profile | Own session/profile and scoped class summary | Denied |
| Student list/detail | Own record only | Contract-scoped | Contract-scoped to homeroom class | Denied |
| Class attendance recap | No | No via homeroom route | Read-only, active assignment + backend class/semester validation | Denied in frontend; backend admin API unchanged |
| Class schedule | No | Teaching view only | `view=homeroom`, requested class is revalidated by backend | Denied |
| Gradebook | Own visible records | Assigned teaching scope; manual component updates per contract | Read-only; backend `_home` scope | Denied |
| Report card | Own published/locked V2 reports | Read-only V1 summary | Read-only V2 report/lines in current homeroom scope | Denied in frontend; Odoo admin operations unchanged |
| Attendance/grade/report writes | No | Only documented subject-teacher operations | No homeroom mutation exposed | No School Portal access |

`homeroom_teacher` is a distinct backend role from `subject_teacher`. A user may receive either or both roles only through authenticated backend profile mapping; the frontend never synthesizes them. Route guards cover direct URLs. API ownership/scope remains authoritative. Admin-facing Students/Teachers source modules are not included in `src/modules/index.js`; they remain dormant local code and are not active routes. The login selector no longer offers Admin, and successful authentication with no portal role is immediately logged out/denied. The technical ConnectionTest page is also unregistered. `system_admin`/`academic_admin` definitions and provisioning APIs remain untouched in Odoo and OpenAPI.

## API 2.4.0 role correction — 2026-12-04

| Capability | student | subject_teacher | homeroom_teacher | academic/system admin in portal |
|---|---|---|---|---|
| Assignment read | Own class/audience as backend decides | Assigned teaching scope | Backend lists role, but no teacher authoring controls | Denied |
| Assignment authoring | No | Create/edit/delete eligible draft; publish assigned task | No write controls | Denied in portal; backend remains authoritative |
| Submission/file access | Own submission, revisions, files | Assigned task submission/file scope | Read-only assigned enrollment submission list per candidate contract; no file access implied | Denied in portal |
| Grading/gradebook write | No | Grade eligible submitted/late work; update existing eligible manual component | No | Denied in portal |
| Attendance | Own history/recap | Assigned sessions; update marked roster and submit complete session | Read-only homeroom recap | Denied in portal; reopen stays Academy-admin only |
| Homeroom monitoring | No | No implicit homeroom access | Assigned class students, recap, summary gradebook, report detail/note/review per contract | Denied in portal |
| Report finalization/publication | No | No | No; note/review only | Portal denied; Odoo admin permissions unchanged |

The authenticated profile role value is `homeroom_teacher`; frontend does not introduce a `homeroom` alias. API `x-roles` and ownership/data scope remain authoritative; client filters are not permission grants. Current implementation and direct-URL route guards do not have browser/UAT verification. Candidate 2.4.0 is not evidenced on staging.

### Teacher grade entry — 2026-12-04

`subject_teacher` may read gradebooks only in backend-assigned scope and may PATCH an existing manual component only where the gradebook is editable and the policy permits the value. The UI's teaching-assignment filter is loaded from the session-scoped assigned endpoint; it is a usability filter and does not grant access. Student remains read-only; homeroom remains summary/read-only; no role permission was broadened in this task.
