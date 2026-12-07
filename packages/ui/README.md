# @chouket/weave-ui

> **Alpha.** Weave 0.x may change between minor versions. Pin the exact version.

Accessible React components, the page renderer of Weave projects and self-contained styles.

## Install

```sh
npm install @chouket/weave-ui react react-dom
```

Load the styles once, then wrap the interface in a `ck-ui` surface:

```tsx
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import { Button } from "@chouket/weave-ui/components";

export function App() {
  return (
    <main className="ck-ui">
      <Button>Save</Button>
    </main>
  );
}
```

| Import | Use |
| --- | --- |
| `@chouket/weave-ui` | `Page` renders a validated Weave project. |
| `@chouket/weave-ui/components` | The components. Interactive ones are marked `'use client'`; static ones (`PageHead`, `ListRowStatic`, `StatusPill`, `EmptyState`, `DetailList`, `StatTile`…) can be imported from a React Server Component. |
| `@chouket/weave-ui/studio` | The Studio workspace layout. Load `studio.css` after `styles.css`. |
| `@chouket/weave-ui/documentation` | Documentation articles, tables and search. Load `documentation.css` after `styles.css`. |
| `@chouket/weave-ui/styles.css` | Components and page styles only. Load `foundation.css` first. |
| `@chouket/weave-ui/foundation.css` | Tokens, fonts, primitives, brand styles and the baseline of `body`. Load it before `styles.css`. |

Weave UI renders no fixed visible text: every label comes from your application or from a property with an English default.

Documentation: https://weave.chouket.be/docs/

## License

Apache-2.0 (`LICENSE`, `NOTICE`). The fonts in `dist/assets/` are under the SIL Open Font License 1.1 (their `.OFL` files sit next to them). The Chouket and Weave logos in `dist/assets/` are trademarks: see `TRADEMARKS.md`.
