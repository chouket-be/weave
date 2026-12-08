# Adopt or update Weave UI

Weave is published on npm as five packages that share one version number:

- `@chouket/weave-tokens`: the design tokens.
- `@chouket/weave-ui`: the React components, styles and fonts.
- `@chouket/weave-brand`: the Chouket and Weave logos.
- `@chouket/weave`: the engine, which Weave UI uses to render pages.
- `@chouket/weave-server`: runs one project with its records behind a token; adopting Weave UI does not require it.

Weave is in alpha: a minor version may break the API, so pin an exact version and read the changelog before updating. Existing production builds should keep their current version or checked-in CSS until the consuming project has reviewed the update.

## Bundled websites and apps

Install Weave UI with an exact version. It brings the engine, the tokens and the logos with it:

```sh
npm install --save-exact @chouket/weave-ui
```

A project that needs only the design tokens installs `@chouket/weave-tokens` instead.

Import only what you need, before your project’s own CSS:

```js
import "@chouket/weave-tokens/tokens.css";
```

To adopt the editorial fonts, import `@chouket/weave-ui/styles.css` and use `var(--ck-font-sans)` or `var(--ck-font-serif)`.

To opt in to the full foundation, import `@chouket/weave-ui/foundation.css`. It loads tokens, fonts, primitives and brand styles in order, including baseline styles for `body`, headings, links and focus. Don’t add it just to get tokens.

JavaScript and TypeScript consumers import token data from `@chouket/weave-tokens`.

React applications import the components from `@chouket/weave-ui/components` and their styles from `@chouket/weave-ui/foundation.css` then `@chouket/weave-ui/styles.css`, inside a surface with the `ck-ui` class. The packages ship compiled ES modules and TypeScript declarations.

## Static websites

From a checkout at the reviewed revision, copy `packages/tokens/dist/tokens.css` into your site and load it before your local stylesheet.

If you use the full foundation, copy these folders, then adjust the imports at the top of `styles/index.css` and keep the font licenses intact:

- `packages/ui/styles/`
- `packages/ui/fonts/`
- `packages/tokens/dist/`

No runtime request to another site is needed to deploy the vendored files.

## Moving from older token packages

The theme contract is `data-theme="light"` or `data-theme="dark"` on `<html>`; leave it unset to follow the OS. Migrate old color and spacing variables to `--ck-*` roles one usage at a time. Keep product-specific themes local rather than overwriting them during migration.

## Review the update

1. Start with tokens only. Keep existing theme attributes, local overrides and interaction code until their replacements are reviewed. Adopt typography, the Chouket logo, or shared styles as separate visual changes.
2. Check existing pages in light and dark modes and at desktop and phone widths. Exercise keyboard focus, themes, and reduced motion; check that fonts and images load from the built site.
3. Commit the updated archives or lockfile, or the vendored CSS and assets. Roll back by reverting that consumer commit.

The showrooms demonstrate the styles; `apps/docs/components/site.js` is demo code, not a dependency for an existing app. Keep the project’s own theme, tabs and navigation controllers.
