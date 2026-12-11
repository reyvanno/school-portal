
# Prompt — Bug Investigation and Debugging

## Objective

Investigate and fix one reported frontend issue.

## Investigation

1. Reproduce the reported behavior if possible.
2. Inspect the relevant source files.
3. Trace the execution flow.
4. Inspect browser errors or logs provided by the user.
5. Check API request method, URL, parameters, status, and response.
6. Identify the actual root cause before changing code.
7. Distinguish frontend, backend, network, and configuration problems.

## Fixing Rules

- Fix only the confirmed issue.
- Prefer the smallest safe change.
- Follow existing architecture.
- Do not hide errors with dummy data or fake success states.
- Do not change API contracts without confirmation.
- Do not modify unrelated features.
- Do not guess backend behavior.
- Ask for missing evidence when the root cause cannot be established.

## Safety

- Preserve all local changes.
- Do not use destructive Git commands.
- Do not delete files unnecessarily.
- Do not expose credentials or session cookies.
- Do not commit or push.

## Validation

1. Review the modified code.
2. Run the relevant build or test.
3. Explain what was fixed.
4. Identify what still requires manual browser or backend verification.

## Required Output

1. Reported problem.
2. Root cause and evidence.
3. Files modified.
4. Fix applied.
5. Validation results.
6. Remaining risks.
