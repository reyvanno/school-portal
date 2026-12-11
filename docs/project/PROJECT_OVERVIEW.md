# School Portal Project Overview

## Current scope

Frontend: Vue 3, Vite, Pinia, Vue Router, Axios, Tailwind CSS v4. Backend: Odoo 19 Community with custom JSON APIs and session authentication. Odoo is the source of truth for identity, academic data, attendance, and finance.

The active delivery scope is **student** and **subject_teacher**. Library, cooperative/e-commerce, homeroom workflows, admin/master-data CRUD, and account provisioning through the web are excluded. Existing files for excluded features are retained and are not registered as active Academy routes unless separately authorized.

### Scope decision update — 2026-12-03

The project owner has now authorized **homeroom_teacher** read-only class workflows. This supersedes the earlier exclusion above for homeroom only. The active portal personas are student, subject_teacher, and homeroom_teacher. Admin frontend access remains disabled; Odoo admin roles and backend operations are unchanged. Wali Kelas can read assigned students, class attendance recap, assigned-class schedule, gradebook, and report cards where the active contract permits. No student/master-data, attendance, grade, or report mutation is exposed to this role.

## Frontend architecture

- `src/api/client.js`: shared Axios client, configured base URL and credentials.
- `src/services/` and `src/stores/`: shared authentication and session state.
- `src/router/index.js`: application routes and authentication/role guards.
- `src/config/navigation.js`: role-filtered navigation.
- `src/modules/`: feature pages, services, and route definitions.
- `src/modules/index.js`: active feature route registration.

## Current feature state

Profile, role dashboards, schedule, student attendance, assignment management/submission/review, gradebooks/student report cards, read-only teacher report summaries, and student fees have frontend implementations. Subject teachers can update existing manual gradebook components through the source-backed V2 PATCH; component/policy configuration remains admin-only. New integrations follow the canonical OpenAPI; the only backend source package retained in this repository is the older 1.8.1 archive, not the 1.10.0 candidate. Several Phase 2 V2 operations are marked clone-tested and unavailable on staging; those integrations remain runtime NOT_TESTED. Backend HTTP evidence is not browser verification of the Vue application. See `FEATURE_MATRIX.md` for per-role status.

## Authority and integration

Final business requirements from the project owner define business behavior. API documentation and runtime evidence determine the technical integration contract. Any mismatch is tracked as a documentation/API discrepancy or integration gap; frontend code must not invent endpoint contracts or bypass backend authorization.

## Academy API 2.4.0 status — 2026-12-04

The repository canonical Academy OpenAPI is `docs/api/academy/openapi.yaml` at 2.4.0. Its delivery copy is retained as `docs/api/candidates/openapi-2.4.0-delivery-copy.yaml` with the same SHA-256. The candidate/addon was reported tested on an isolated clone, not deployed to staging; runtime, browser UI, and UAT remain NOT_TESTED for this work. The newer handoff, changelog, and revision result were inventoried; referenced 1.10.0 source, mirror, manifest, test harness, and evidence were not present, so clone results cannot be independently reproduced here.

Student, subject_teacher, and `homeroom_teacher` routes are active in frontend. Portal login/route access denies backend admin roles, while Odoo roles and admin APIs remain untouched. Details and endpoint status are in FEATURE_MATRIX, API_INTEGRATION_MAP, ROLE_PERMISSION_MATRIX, and CODEX_HANDOFF.
