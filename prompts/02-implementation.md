
# Prompt — Feature Implementation

## Objective

Implement one explicitly requested frontend feature or task.

## Before Implementation

1. Read AGENTS.md.
2. Inspect the relevant existing module.
3. Check existing components, services, stores, and routes.
4. Check the available API contract.
5. Identify the minimum files that need modification.
6. Report any missing requirements or API information before making assumptions.

## Implementation Rules

- Follow the existing Vue 3 architecture.
- Use the existing Axios client.
- Reuse existing Pinia stores and utilities.
- Follow existing routing and authorization conventions.
- Maintain the current UI design.
- Implement loading, error, empty, and success states where applicable.
- Use actual API responses.
- Do not introduce dummy data unless explicitly requested.
- Do not expose secrets.
- Avoid unrelated refactoring.
- Keep the implementation focused and maintainable.

## Safety Restrictions

- Preserve all existing local changes.
- Never use destructive Git commands.
- Do not delete existing files unless explicitly required.
- Do not commit or push.
- Do not change backend code.
- Do not change API contracts without explicit approval.
- Do not silently expand the requested scope.

## Validation

After implementation:

1. Inspect the final diff.
2. Check for unintended file modifications.
3. Run npm.cmd run build if appropriate.
4. Report build errors honestly.
5. Mention anything that still requires browser or backend testing.

## Required Output

1. Implementation summary.
2. Files created or modified.
3. Important technical decisions.
4. Build result.
5. Remaining limitations.
6. Next recommended action.
