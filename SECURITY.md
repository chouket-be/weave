# Security policy

## Supported versions

Security fixes land on the current 0.x line of the published packages (`@chouket/weave`, `@chouket/weave-ui`, `@chouket/weave-server`, `@chouket/weave-tokens`, `@chouket/weave-brand`). Update to the latest patch or minor release.

## Reporting a vulnerability

Report vulnerabilities privately through GitHub's private vulnerability reporting on `chouket-be/weave` (the Security tab, then "Report a vulnerability"). Do not open a public issue, pull request or discussion for a security problem. Include a reproduction, the affected file or package, and the impact you see; we aim to acknowledge reports within a week.

If you believe a secret is committed in this repository or its history, report it privately too, so it can be revoked before anything is removed.

## Scope notes

The Weave server is meant to run on a trusted network, behind an HTTPS edge, and keeps its records in a local SQLite file next to the project; visitors sign in with one token supplied in `WEAVE_TOKEN`. The documentation site is static. The repository itself is public by design: never commit credentials, tokens or private material to it.
