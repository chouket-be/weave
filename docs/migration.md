# Adopt or update Weave UI in an existing project

Weave's design packages are `@chouket/weave-tokens` (design tokens), `@chouket/weave-ui` (React components, styles and fonts) and `@chouket/weave-brand` (Chouket and Weave logos). `@chouket/weave-ui` also depends on the engine, `@chouket/weave`, for its page renderer. Until they are published on npm, pack them from a Weave checkout at the revision you reviewed. Existing production builds should keep their current version or checked-in CSS until the consuming project has reviewed the update.

## Bundled websites and apps

From a Weave checkout, pack the packages, then install the archives in the consuming project:

```sh
npm ci
archives=$(mktemp -d)
npm pack -w @chouket/weave-tokens -w @chouket/weave-brand -w @chouket/weave -w @chouket/weave-ui --pack-destination "$archives"

cd /path/to/your-project
npm install --save-exact "$archives"/chouket-weave-*.tgz
```

Import only what you need, before your project’s own CSS:

```js
import "@chouket/weave-tokens/tokens.css";
```

To adopt the editorial fonts, also import `@chouket/weave-ui/fonts.css` and use `var(--ck-font-sans)` or `var(--ck-font-serif)`. To opt in to the full foundation, import `@chouket/weave-ui/styles/index.css`. It loads tokens, fonts, primitives and brand styles in order, including baseline styles for `body`, headings, links and focus. Don’t add it just to get tokens. JavaScript and TypeScript consumers import token data from `@chouket/weave-tokens`.

React applications import the components from `@chouket/weave-ui/components` and their styles from `@chouket/weave-ui/components.css`, inside a surface with the `ck-ui` class. The project must be able to compile the package's TSX sources.

## Static websites

From a checkout at the reviewed revision, copy `packages/tokens/dist/tokens.css` into your site and load it before your local stylesheet. If using the full foundation, copy `packages/ui/styles/`, `packages/ui/fonts/` and `packages/tokens/dist/` and adjust the imports at the top of `styles/index.css`; keep the font licenses intact. No runtime request to another site is needed to deploy the vendored files.

## Moving from older token packages

The theme contract is `data-theme="light"` or `data-theme="dark"` on `<html>`; leave it unset to follow the OS. Migrate old color and spacing variables to `--ck-*` roles one usage at a time. Keep product-specific themes local rather than overwriting them during migration.

## Review the update

1. Start with tokens only. Keep existing theme attributes, local overrides and interaction code until their replacements are reviewed. Adopt typography, the outline mark, or shared styles as separate visual changes.
2. Check existing pages in light and dark modes and at desktop and phone widths. Exercise keyboard focus, themes, and reduced motion; check that fonts and images load from the built site.
3. Commit the updated archives or lockfile, or the vendored CSS and assets. Roll back by reverting that consumer commit.

The showrooms demonstrate the styles; `apps/docs/components/site.js` is demo code, not a dependency for an existing app. Keep the project’s own theme, tabs and navigation controllers.
