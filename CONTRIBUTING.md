# Contribute to Weave

This page is for people who change Weave itself. To build with Weave, start with the [documentation](https://weave.chouket.be/docs/).

## Set up

Use Node 26 and run `npm ci` at the repository root. The packages are npm workspaces under `packages/`.

## Check a change

- Run `npm run check` before every commit.
- Run `npm run build:docs` when the documentation or the component guide changes, then `npm run test:browser`.
- A pull request that changes a published package adds a release note with `npx changeset`. [Releasing Weave](RELEASING.md) explains the bump to choose.
- Report security problems privately as described in [SECURITY.md](SECURITY.md); do not open a public issue for them.

## Change the design tokens

The tokens have one source, `packages/tokens/source.json`.

1. Change `packages/tokens/source.json`.
2. Run `npm run build:tokens` to regenerate `packages/tokens/dist/`.
3. Run `npm run check`. It fails if `packages/tokens/dist/` does not match the source.
4. Commit the source and the regenerated `packages/tokens/dist/` together.

## Change the logos

The Chouket and Weave logos are in `packages/brand/`: `vector/` for the SVG sources, `raster/` for the PNG copies and app icons, and `weave/` for the Weave signatures. Each logo has a version for dark backgrounds with the same shape, and a 224-pixel-high PNG copy; `npm run check` verifies that both exist. The files are trademarks and are not covered by the code licenses: see [TRADEMARKS.md](TRADEMARKS.md).

## Write documentation

The guides are the Markdown files of `docs/`. Write them for people who use Weave, and keep maintenance steps on this page. List tokens, files or options in a table or a list rather than in a sentence, and keep each paragraph to four inline code spans at most: `test/docs-prose.test.mjs` checks it.
