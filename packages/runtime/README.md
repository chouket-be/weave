# @chouket/weave

> **Alpha.** Weave 0.x may change between minor versions. Pin the exact version.

The Weave engine: validate `weave.json` projects, check their connections before publication and run their interactions.

## Install

```sh
npm install @chouket/weave
```

```ts
import { validate, validatePublication } from "@chouket/weave";

const project = validate(JSON.parse(source));
validatePublication(project);
```

| Import | Use |
| --- | --- |
| `@chouket/weave` | Browser-safe: the project format, interactions and compositions. |
| `@chouket/weave/node` | **Node only.** Read and save projects and JSON files, and compile the TypeScript entries of components (needs `vite` installed). |

Documentation: https://weave.chouket.be/docs/

## License

Apache-2.0 (`LICENSE`, `NOTICE`).
