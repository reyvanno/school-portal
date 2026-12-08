# Decision Log

## 2026-12-02 — Student and subject-teacher scope

The active feature scope is limited to students and subject teachers. Library, cooperative, homeroom, admin/master-data CRUD, and web account provisioning are excluded. Retain existing files; do not register excluded workflows as active routes without a new requirement.

## 2026-12-02 — API verification labels

Keep IMPLEMENTED, API_CONNECTED, RUNTIME_VERIFIED, UI_VERIFIED, UAT_VERIFIED, BLOCKED, NOT_IMPLEMENTED, and NOT_TESTED distinct. Existing HTTP evidence is not browser or end-to-end verification.

## 2026-12-02 — Teacher attendance first slice

Expose only GET attendance sessions for subject teachers because the documented endpoint, role, and staging GET evidence exist. Do not implement session creation, marking, editing, or submission until active contract and permission evidence is confirmed.

## 2026-12-02 — Assignment detail read-only slice

Expose a role-guarded detail view using the documented and source-inspected GET contract, with data scope enforced by the backend session. The endpoint is documented as clone-tested but unavailable on staging; therefore runtime status remains BLOCKED and all submission/mutation operations remain absent.

## 2026-12-02 — Source-backed integration despite staging gap

Per the project owner's latest execution decision, if active OpenAPI and archived backend source define the operation, implement the frontend integration even when staging deployment is unavailable. Mark runtime NOT_TESTED/BLOCKED; never claim UAT. Continue to withhold operations when schema, business behavior, identity scope, or required data source is unclear. This supersedes earlier sequencing decisions that deferred all mutations solely until staging verification.

## 2026-12-02 — Submission API version split

Use Academy V1 `IntegratedSubmission` GET/POST contracts for the student's own submission and teacher review because the response includes `submission_content`. Use the source-backed V2 grade endpoint for score/feedback. V2 submission summary alone is insufficient for review because it omits answer content. This mixed version flow remains runtime NOT_TESTED.

## 2026-12-02 — Partial teacher attendance updates

Allow PUT only for student IDs already returned by the authenticated session detail endpoint. Do not fabricate roster members. If detail returns no records, attendance entry remains blocked until a contract-backed roster endpoint is identified.
## 2026-12-02 — Decision: revision endpoint and assignment read scope

Use V1 POST submit only for an initial text submission. For an existing submitted/late submission, use the explicit V2 revision POST because its contract requires a revision reason and archived source stores immutable revision history. Do not call it on graded records; backend rejects those. Runtime remains NOT_TESTED.

Do not use generic V1 assignment collection/detail for student/subject_teacher reads until backend enforces the role data scope declared by V1 OpenAPI. Archived source includes a description serializer but does not filter assignment reads by student class or teacher teaching assignment. Continue using V2 scoped assignment reads, even though the current V2 DTO omits description.

## 2026-12-03 — Academic grade/report integration decisions

1. Keep student gradebook/report reads on session-scoped V2 endpoints; do not use V1 report-card reads for students because inspected source does not enforce self-only report scope.
2. Do not wire generic V1 `/api/v1/academy/grades` into teacher gradebook: its source teacher read domain is unscoped and the resource maps to assignment submissions, while V2 gradebook component PATCH is policy-aware.
3. Subject teachers may only update existing manual components through the existing V2 PATCH when scope/status/policy permit. Do not provide component or policy CRUD because active API reserves policy create to academic/system admins and provides no teacher component CRUD.
4. Subject-teacher reports use a read-only V1 summary only. Do not expose finalize/publish/revise controls; available APIs are admin-only, and V2 detail role list excludes subject_teacher.
5. Do not calculate final grades, infer missing academic labels, or invent semester/year filters. Keep those gaps explicit until scoped API fields/parameters are documented.
6. Keep student report cards on V2. Archived V1 list/detail authorize students without applying a self-ownership domain; backend must repair/remove V1 student access even though the frontend does not use it.

## 2026-12-03 — Homeroom read-only frontend and admin portal denial

The project owner authorized a `homeroom_teacher` portal slice, superseding the earlier student/subject-teacher-only scope for those read-only class workflows. Use backend role `homeroom_teacher` exactly as returned by the authenticated profile. Implement only contract-backed GET flows for class assignments, students, attendance recap, homeroom schedule, gradebooks, and report cards. Do not infer active assignment from the DTO's `active` archive flag; server validates current class/date scope. Homeroom cannot edit student master data, attendance, grades, or report state. Subject teachers do not gain homeroom pages automatically.

Remove Admin as a School Portal login choice and deny authenticated profiles without one of `student`, `subject_teacher`, or `homeroom_teacher` from protected portal routes. Keep Odoo admin roles, backend endpoints, and dormant unregistered admin source modules intact. This is frontend access policy only.

## 2026-12-04 — Academy 2.4.0 contract selection

`docs/api/academy/openapi.yaml` is the repository canonical contract because the root Odoo delivery identifies 2.4.0 and its SHA-256 matches the local root OpenAPI exactly; no version-only assumption was used. The mirror named by handoff was absent, so its parity is NOT_VERIFIED. Prior OpenAPI was preserved as a candidate and no historical file was deleted. 2.4.0 is a candidate reported as tested on an isolated clone; it is not evidence of deployment/runtime on staging.

Use endpoint versions per resource contract. Continue `/api/v1/auth/`, V1 resources still active/canonical, and use V2 where the contract defines that resource. Never globally rewrite V1 to V2. Do not call V1 non-Academy attendance routes marked `historical_not_active`.

Portal role access remains student, subject_teacher, and exact backend role homeroom_teacher. Admin roles remain on Odoo but have no School Portal login choice, menu, or active admin route. Backend authorization remains required.

## 2026-12-04 — Teacher grade list filters

Use only the gradebook filters declared by active OpenAPI 2.4.0 (`semester_id`, `teaching_assignment_id`, generic `search`, plus other documented list filters). For subject teachers, populate assignment options from their existing session-scoped `GET /api/v2/academy/teaching-assignments`; treat this as a UI filter while backend `assigned` scope remains the security boundary. Do not infer display names from IDs, expand role access, or add score limits beyond the active policy. Grade mutations still require explicit approval before any staging test.
