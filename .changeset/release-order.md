---
"@chouket/weave-ui": patch
---

Publish each package only after its exact dependencies are visible on npm, and install the published packages from the registry in an empty project right after a release, so `@chouket/weave-ui` can no longer be on npm before `@chouket/weave-brand`.
