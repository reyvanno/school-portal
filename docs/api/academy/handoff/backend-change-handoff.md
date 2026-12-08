# Academy backend change handoff

The current backend requirements and acceptance criteria are maintained in [`../../../handoff/BACKEND_REQUIREMENTS.md`](../../../handoff/BACKEND_REQUIREMENTS.md). This page is the API documentation entry point for those requests; it does not assert that they are implemented or deployed.

## Current integration gaps

- OpenAPI 2.4.0 and addon `school_academy 19.0.1.10.0` are documented as a clone-tested candidate, not confirmed staging deployment.
- The revision report records candidate behavior and clone test claims. The source package, mirror, manifest, test harness, and referenced raw evidence are not all present here for independent reproduction.
- Current staging at `127.0.0.1:8070` could not be reached from this environment. No authenticated role endpoint was tested in this task.

Backend changes must be confirmed through the active contract/source and deployment evidence before frontend runtime status is advanced.
