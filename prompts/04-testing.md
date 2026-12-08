
# Prompt — Feature Testing and Validation

## Objective

Validate one requested frontend feature without unnecessarily changing its implementation.

## Testing Scope

1. Inspect the relevant feature files.
2. Check route registration.
3. Check role-based navigation and access.
4. Check API service configuration.
5. Check request parameters.
6. Check response processing.
7. Check loading, error, empty, and success states.
8. Check responsiveness where relevant.
9. Check console and build errors when test access is available.

## Build

Run:

npm.cmd run build

Report the actual command result.

## API Validation

When API integration is involved:

- Verify the request URL and HTTP method.
- Verify request parameters.
- Verify authentication requirements.
- Verify the response structure.
- Distinguish HTTP success from business-data success.
- Do not claim live integration is verified based only on a successful build.
- Do not invent backend test results.

## Restrictions

- Do not modify code unless explicitly requested.
- Do not add dummy data.
- Do not change backend code.
- Do not alter proxy configuration without approval.
- Preserve all existing local changes.
- Do not use destructive Git commands.
- Do not commit or push.

## Required Output

1. Feature tested.
2. Files inspected.
3. Build result.
4. Test results.
5. Passed checks.
6. Failed or unverified checks.
7. Recommended next action.
