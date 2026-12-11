# AGENTS.md — School Portal

## 1. Project Overview

School Portal is a web-based school information portal.

Project architecture:
- Frontend: Vue 3
- Build tool: Vite
- State management: Pinia
- Routing: Vue Router
- HTTP client: Axios
- Styling: Tailwind CSS v4
- Backend: Odoo 19 Community
- Backend communication: Custom HTTP JSON API
- Authentication: Odoo session-based authentication

The frontend developer is responsible for frontend implementation and API integration. Do not modify Odoo backend code unless explicitly requested.

## 2. General Working Rules

- Inspect relevant files before making changes.
- Understand existing architecture before implementing anything.
- Work only on the requested task.
- Do not rewrite unrelated components or modules.
- Do not refactor working code without a clear reason.
- Preserve all existing local changes.
- Never use destructive Git commands such as git reset --hard, git clean -fd, or equivalent.
- Do not overwrite existing files without inspecting their contents.
- Do not install new dependencies unless necessary and approved.
- Do not create duplicate services, stores, components, or utilities.
- Reuse existing project conventions.

## 3. Frontend Architecture

Follow the existing project structure.

Main directories:
- src/api/: Axios client and API configuration.
- src/services/: Shared services.
- src/stores/: Pinia stores.
- src/router/: Router configuration.
- src/config/: Shared configuration.
- src/components/: Reusable components.
- src/modules/: Feature-based modules.
- src/pages/: Shared application pages.

Feature modules should remain separated by domain.

Example:
src/modules/schedule/
- pages/
- services/
- components/
- schedule.routes.js

Do not move files or restructure directories unless explicitly requested.

## 4. API Integration Rules

- Use the existing shared Axios client.
- Do not create a separate Axios instance without approval.
- Use the configured API base URL and Vite proxy.
- Keep withCredentials enabled for session-based authentication.
- Do not expose passwords, tokens, session cookies, or secrets.
- Never place private credentials in VITE_ environment variables.
- Do not send student_id or teacher_id manually unless the API contract explicitly requires it.
- Follow the documented API contract.
- Do not invent endpoints, request parameters, response fields, or permissions.
- Distinguish AxiosResponse from the API response body.

Current API conventions:
- Authentication: /api/v1/auth/
- Academy: /api/v1/academy/ and /api/v2/academy/ are both in use.
- Select the API version from the documentation and endpoint contract for the specific feature being implemented.
- Do not assume V2 automatically replaces V1, or that V1 automatically replaces V2.

For API responses, verify the actual response structure before implementing data mapping.

A successful HTTP status does not necessarily mean business data exists.

### API Documentation Priority

- Treat docs/api/ as the primary reference for frontend API integration.
- Read the relevant API README and handoff documentation before implementing an API feature.
- Check the OpenAPI specification for endpoint definitions, schemas, parameters, and responses.
- Do not assume an endpoint is operational just because it exists in OpenAPI.
- Respect implementation status and staging verification notes in the documentation.
- For Academy, use `docs/api/academy/openapi.yaml` as the repository canonical contract when the Academy README identifies it as canonical; verify deployment/runtime status separately and do not promote clone evidence to staging verification.
- If API documentation conflicts with actual runtime behavior, report the discrepancy instead of silently changing the implementation.

## 5. Final Business Requirements Authority

- Business requirements explicitly provided by the project owner in the project conversation and designated as final decisions are FINAL and APPROVED.
- This approval is authoritative for the required business needs and behavior. It is not evidence that a specific endpoint is available, deployed successfully, or verified through runtime testing.
- Do not challenge, reinterpret, or replace approved business requirements based on older documentation or assumptions.
- Do not ask the project owner to reconfirm a requirement that has already been designated as a final decision.
- Treat OpenAPI, handoff documents, and staging evidence as technical integration references, not as authority to redefine approved business requirements.
- Verify endpoint availability, schemas, responses, permissions, and runtime status using the relevant API documentation and available test evidence.
- If technical documentation conflicts with an approved requirement, report it as a documentation/API discrepancy; do not change the business requirement.
- Implement the approved requirement using the actual Odoo API contract and existing project architecture.
- If an endpoint or technical detail is unverified, report the integration gap specifically. Do not invent endpoints or claim integration succeeded.
- Business roles and user responsibilities follow the project owner's final requirements. Access to each API endpoint must follow its active API contract.
- If the API's documented permissions do not satisfy a final business requirement, do not change the requirement or create frontend permissions to bypass the API. Report the exact integration gap, including the affected role, endpoint, method, required access, and documented access, and request the relevant backend contract or change.
- Inspect endpoint schemas, request parameters, response structures, role permissions, and existing frontend implementation before coding.
- Do not invent endpoints or fabricate API responses. If a technical integration detail is missing, identify the exact gap and request the relevant backend contract.
- Preserve all existing local changes and follow the project's implementation rules.

## 6. Authentication and Authorization

- Use the existing Pinia authentication store.
- Reuse existing role and permission checks.
- Respect the backend authorization rules.
- Frontend role filtering is not a replacement for backend security.
- Do not hardcode individual user identities or assign the logged-in user's roles locally; use role data from the authenticated profile.
- Define authorization policies only with role identifiers required by final project requirements and the active API contract.
- Do not add dummy authentication or bypass login.

Known backend roles include:
- system_admin
- academic_admin
- subject_teacher
- homeroom_teacher
- student
- library_staff
- cooperative_staff
- canteen_staff
- finance_staff
- commerce_manager

Use business roles relevant to the feature as defined by the project owner's final requirements. Apply route, menu, and endpoint access according to the active API contract; if these do not align, report the integration gap as described in Section 5. Do not invent or grant endpoint permissions in the frontend.

## 7. UI and UX Rules

- Maintain the existing design system and visual consistency.
- Support loading, error, empty, and success states.
- Provide meaningful error messages.
- Do not hide API failures by displaying fake success states.
- Do not use dummy data unless explicitly requested.
- Ensure layouts remain responsive.
- Preserve existing sidebar and navigation behavior.

## 8. Coding Rules

- Use Vue 3 Composition API following existing conventions.
- Prefer reusable components when they provide real value.
- Keep business logic out of presentation components where practical.
- Use clear and consistent naming.
- Avoid unnecessary abstractions.
- Avoid unnecessary comments.
- Handle asynchronous requests and errors properly.
- Avoid stale responses overwriting newer results.

## 9. Git and File Safety

- Never discard user changes.
- Check git status before modifying files.
- Do not commit or push unless explicitly requested.
- Do not switch branches unless explicitly requested.
- Preserve untracked files.
- Report all modified, created, and deleted files.

## 10. Required Workflow

For each task:

1. Read the relevant project files.
2. Inspect existing implementation and dependencies.
3. Identify the smallest safe change.
4. Explain important assumptions or missing API information.
5. Implement only the requested scope.
6. Run npm.cmd run build when appropriate.
7. Report the result honestly.

For API integration tasks:
- Inspect the relevant API documentation before writing code.
- Verify endpoint availability and response structure when runtime access is available.
- If runtime access is unavailable, clearly state that API integration has not been verified.
- Never replace unavailable API responses with fabricated data.

For audit-only tasks:
- Do not modify any files.
- Do not execute backend requests unless explicitly requested.
- Report findings and recommendations.

For implementation tasks:
- Do not silently expand the task scope.
- Do not add dummy data to conceal missing backend data.
- Do not claim API integration is verified merely because the frontend builds.

### Windows Command Rules

- Use npm.cmd for npm commands in Windows CMD environments.
- Run npm.cmd run build after frontend implementation when appropriate.

## 11. Final Report Format

Every completed task should include:

1. Task summary.
2. Files inspected.
3. Files created or modified.
4. Important implementation details.
5. Build or test results.
6. Remaining issues and dependencies.
7. Recommended next step.

Keep reports concise and avoid repeating the entire project context.
