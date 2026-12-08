
# Prompt — Code and Integration Audit

## Objective

Perform a read-only audit of the requested feature or module.

## Instructions

1. Inspect only files relevant to the requested task.
2. Trace the implementation flow from router to page, store, service, and API client where relevant.
3. Check consistency with existing project architecture.
4. Verify API request parameters against the available API contract.
5. Verify response processing and field mapping.
6. Inspect authentication and role handling where relevant.
7. Identify missing information that requires backend verification.
8. Check whether existing implementations already solve the requirement.

## Restrictions

- Do not modify, create, or delete files.
- Do not install dependencies.
- Do not execute destructive commands.
- Do not invent API behavior.
- Do not add mock or dummy data.
- Do not make unnecessary backend requests.
- Preserve all local changes.

## Output

Provide:

1. Files inspected.
2. Current implementation flow.
3. Confirmed findings.
4. Potential problems.
5. Frontend issues versus backend dependencies.
6. Recommended next action.

Be concise. Clearly distinguish verified facts from assumptions.
