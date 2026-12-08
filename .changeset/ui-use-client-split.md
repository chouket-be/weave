---
"@chouket/weave-ui": minor
---

Mark the interactive components of `@chouket/weave-ui/components` with `'use client'` and keep the static ones (`PageHead`, `ListRowStatic`, `StatusPill`, `EmptyState`, `DetailList`, `StatTile`, and every component without a hook) free of it, so a React Server Components application can import them from a server component. The entry still exports every component under the same names.
