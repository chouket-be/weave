# Weave

Weave is Chouket's framework for building simple business applications and pages with interactive forms. It brings together a design system, accessible React components, a project engine, a local visual editor and a publishing demonstration:

- **Weave UI** (`@chouket/weave-ui`): React components, styles and fonts, the page renderer and the Studio workspace.
- **Weave tokens** (`@chouket/weave-tokens`): the design tokens, as CSS variables, JavaScript data and types.
- **Weave** (`@chouket/weave`): the engine that validates `weave.json` projects, checks their connections and compiles their TypeScript entries.
- **Weave brand** (`@chouket/weave-brand`): the Chouket and Weave logos and app icons.
- **Weave Studio** (`apps/studio`): the desktop editor, for Linux, macOS and Windows.
- **Site** (`apps/site`): a local publishing demonstration with a generic HTTP contact adapter.

Weave is in **alpha**: versions are `0.x`, and a minor version may break the API. The documentation is at <https://weave.chouket.be/docs/>.

## Install

The four packages are published on npm and always share one version number. In a React 19 application:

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

Install Node 26 and run `npm ci`. Copy `templates/contact-page` or `templates/callback-request` to a working directory, then run `npm run studio`. Choose **Open project** and select the copied folder that contains `weave.json`. Studio edits only `weave.json`; the TypeScript sources next to it stay under the project's control. On Linux, Electron needs the Chromium sandbox configured by the system.

- [Code a first project](docs/first-code-project.md)
- [Build and publish a contact page](docs/contact-page-tutorial.md)
- [Create a TypeScript field and action](docs/create-a-weave-component.md)
- [Build with Weave UI](docs/weave-ui.md)
- [Read the API reference](docs/api-reference.md)
- [Adopt Weave UI in an existing project](docs/migration.md)

Run `npm run dev` for the template preview with local success and failure simulation.

## Studio

Studio shows the project tree on the left, the page or interaction canvas in the center and the inspector on the right. In **Interface**, drag a block from **Add a block** into **Sections** or onto the page, or click a library block to add it at the end. Use **Move up** and **Move down** in the inspector to reorder from the keyboard.

Select a form and open **Interactions**. Drag the blueprint background to pan and a card's handle to move it. Use the zoom buttons, or Ctrl/Command and the wheel, and **Fit cards** to fit the saved arrangement. Drag an output or an existing connection to a compatible input, or activate an output and then an input with Enter or Space. Escape cancels the gesture. **Save draft** saves the card positions and any incomplete connections. **Detach a variant** copies the connections and feedback for the selected form. Use **Preview** and **Simulate a failure** to try both paths before publishing.

When opening another project with unsaved changes, choose **Save and open**, **Open without saving** or **Cancel**.

## Site demonstration

Set `WEAVE_PROJECT` to the absolute path of the saved `weave.json` and run `npm run site`. Open the loopback editor address printed at startup, add a block, edit its display properties and publish. Publishing checks the required connections of each form and snapshots the saved project. Open the public page at the root of the same address. Draft and published copies live under `.site` (override with `WEAVE_SITE_STORAGE`). Studio can stay closed. The Site demonstration is for a trusted developer on loopback.

To test real form delivery, set `WEAVE_CONTACT_URL` to your HTTP receiver and `WEAVE_CONTACT_TOKEN` to its bearer token, in the server environment (see `.env.example`). The receiver accepts a `POST` with the JSON fields `name`, `email` and `message` and returns HTTP 201 on acceptance. A missing setting surfaces as a form failure. Never put credentials into a project file.

## Project-defined callback form

Copy the whole `templates/callback-request` folder and open it in Studio. Select **Your request**, or add another **Callback form**. In **Interactions**, select **Check the slot and send** as the action and connect the submission and feedback ports. **Load project code** asks for approval to compile and preview the custom field; Studio simulates the action outcome.

To run the action from the published page, point Site at the saved project and approve it for the local server:

```bash
WEAVE_PROJECT="/absolute/path/to/callback-request/weave.json" \
  WEAVE_SITE_STORAGE="/absolute/path/to/callback-site-data" \
  WEAVE_TRUST_PROJECT=1 npm run site
```

In `weave.json`, a form declares `field: { name, entry }` and a project action declares an `entry`. Both entries are project-relative TypeScript files with a default export. The field receives `{ root, setValue }` and renders into its frame. The action receives the submitted fields and `{ deliverRequest }`. Site compiles the browser field and the server action into the same published version as the page.

## Reusable blocks and pages

In **Sections**, choose **Compose a block**, select sections, name the composition and click **Group the sections**. Add the composition again from **Add a block** to reuse the same definition. Select an instance, name the variant and click **Detach this block** to fork its sections and interactions. In local Site, enter a page address such as `callback-a` and click **Create the page**. Each page keeps its own published content, connections and compiled code.

## Project format

Version 3 adds named block compositions, placements that reference their definitions and page-specific display overrides. Studio opens versions 1 and 2 and saves version 3.

## Documentation

The documentation is published at <https://weave.chouket.be/docs/> with each release. Run `npm run build:docs` to build the documentation site in `dist-site/`. The documentation and the component guide live in `dist-site/docs/`; the site root only redirects there. The component guide is served under `/docs/components/ui.html`.

## Verification

Run `npm run check` for TypeScript, the component reference, unit tests, the build and the design tokens. Run `npx playwright install chromium`, then `node scripts/verify.mjs`, `node scripts/verify-callback.mjs` and `node scripts/verify-composition.mjs` for the desktop and browser journeys (on Linux, prefix them with `xvfb-run -a`). They use a local test receiver and synthetic data, and save screenshots in `artifacts/`.

## Roadmap and decisions

See the [roadmap](ROADMAP.md) and the [decisions](DECISIONS.md). To change Weave itself, read [Contribute to Weave](CONTRIBUTING.md).

## Licenses

Weave is open core:

- the repository is licensed under the [Apache License 2.0](LICENSE);
- Weave Studio (`apps/studio/`) is licensed under the [PolyForm Noncommercial License 1.0.0](apps/studio/LICENSE);
- the fonts in `packages/ui/fonts/` keep their SIL Open Font License;
- the Weave and Chouket names and logos, including the files of `packages/brand/`, are trademarks and are not covered by these licenses. See [TRADEMARKS.md](TRADEMARKS.md) and [NOTICE](NOTICE).

Weave is made by Matteo Morbée at [Chouket](https://chouket.be/).
