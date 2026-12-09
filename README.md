# Weave

Weave is Chouket's framework for building simple business applications and pages with interactive forms. It brings together a design system, accessible React components and a project engine:

- **Weave UI** (`@chouket/weave-ui`): React components, styles and fonts, the page renderer and the editor workspace.
- **Weave tokens** (`@chouket/weave-tokens`): the design tokens, as CSS variables, JavaScript data and types.
- **Weave** (`@chouket/weave`): the engine that validates `weave.json` projects, checks their connections and compiles their TypeScript entries.
- **Weave brand** (`@chouket/weave-brand`): the Chouket and Weave logos and app icons.
- **Weave server** (`@chouket/weave-server`): runs one project with its records, kept in SQLite, behind a token.

Weave is in **alpha**: versions are `0.x`, and a minor version may break the API. The documentation is at <https://weave.chouket.be/docs/>. To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Install

The packages are published on npm and always share one version number. In a React 19 application:

```sh
npm install @chouket/weave-ui
```

`@chouket/weave-ui` brings `@chouket/weave`, `@chouket/weave-tokens` and `@chouket/weave-brand` with it. Load the styles once, then place the components inside a surface with the `ck-ui` class:

```tsx
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import { Button } from "@chouket/weave-ui/components";

export function App() {
  return <main className="ck-ui"><Button>Save</Button></main>;
}
```

The packages are compiled ES modules with TypeScript declarations; the CSS bundles its fonts and icons, so it also works without a bundler. To use only the design tokens, install `@chouket/weave-tokens` and import `@chouket/weave-tokens/tokens.css`. The engine, `@chouket/weave`, validates projects in the browser and in Node; to read and save `weave.json` files and compile their TypeScript entries from Node, import `@chouket/weave/node`. See [Adopt Weave UI](docs/migration.md) and, for maintainers, [Releasing Weave](RELEASING.md).

## Get started

Install Node 26 and run `npm ci`. The templates show the project format: `templates/contact-page` is a page with a contact form, and `templates/callback-request` adds a TypeScript field and action; `templates/bookings` keeps records with a list and an entry form.

- [Build with Weave UI](docs/weave-ui.md)
- [Create a TypeScript field and action](docs/create-a-weave-component.md)
- [Run an app with records](docs/run-an-app.md)
- [Read the API reference](docs/api-reference.md)
- [Adopt Weave UI in an existing project](docs/migration.md)

In `weave.json`, a form declares `field: { name, entry }` and a project action declares an `entry`. Both entries are project-relative TypeScript files with a default export. The field receives `{ root, setValue }` and renders into its frame. The action receives the submitted fields and `{ deliverRequest }`. Render a project with `Page` from `@chouket/weave-ui`; validate it and compile its entries with `@chouket/weave` and `@chouket/weave/node`.

Weave Studio, the visual editor, is developed separately on these packages.

## Documentation

The documentation is published at <https://weave.chouket.be/docs/> with each release. Run `npm run build:docs` to build the documentation site in `dist-site/`. The documentation and the component guide live in `dist-site/docs/`; the site root only redirects there. The component guide is served under `/docs/components/ui.html`.

## Verification

Run `npm run check` for TypeScript, the component reference, unit tests, the package builds and the design tokens. Run `npx playwright install chromium`, then `npm run test:browser` for the documentation and component guide in a browser.

## Roadmap and decisions

See the [roadmap](ROADMAP.md) and the [decisions](DECISIONS.md). To change Weave itself, read [Contribute to Weave](CONTRIBUTING.md).

## Licenses

Weave is open core:

- the repository is licensed under the [Apache License 2.0](LICENSE);
- the fonts in `packages/ui/fonts/` keep their SIL Open Font License;
- the Weave and Chouket names and logos, including the files of `packages/brand/`, are trademarks and are not covered by these licenses. See [TRADEMARKS.md](TRADEMARKS.md) and [NOTICE](NOTICE).

Weave is made by Matteo Morbée at [Chouket](https://chouket.be/).
