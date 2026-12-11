# Academy API evidence

Evidence is dated and scoped to the environment described by its source. It is not a substitute for the active OpenAPI contract or proof of current staging availability.

- [`academy-frontend-staging-http-evidence-20261127.json`](academy-frontend-staging-http-evidence-20261127.json): sanitized HTTP evidence from the November 2026 handoff. It predates the 2.4.0 candidate and does not verify the current staging deployment.
- [`../../../uat/http-evidence.json`](../../../uat/http-evidence.json): separate UAT evidence for the environment and date stated in [`../../../uat/README.md`](../../../uat/README.md); do not equate backend HTTP checks with Vue browser UAT.

No credentials, cookies, session identifiers, or CSRF secrets belong in this folder.
