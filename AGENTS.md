# Weave

## Repository

- Use Node 26 and npm workspaces. Check every new dependency version with `npm view`, and record the dependency in `DECISIONS.md`.
- Run `npm run check` before every commit. Run `npm run build:docs` when the documentation or the component guide changes.
- Never name a product or a client that uses Weave, in code, comments, docs, tests or decisions. Write "an application" or "the first consumer".
- Run `npm run check:public` before every push. It reads a private term list outside the repository and must report no private reference.
- Keep plans and specs outside this repository. Code, tests, `DECISIONS.md`, the documentation and the release notes record what changed and why.
- Keep everything in English. Weave UI renders no fixed visible text: every label comes from the application or from a property with an English default (`test/ui-literals.test.mjs`).

## Design system

- Use `packages/tokens/source.json` as the canonical source. Run `npm run build:tokens` and commit the regenerated `packages/tokens/dist/` when tokens change.
- For the two-tone Chouket identity, use `packages/brand/vector/chouket.svg` or `packages/brand/vector/chouket-mark.svg`. Use `packages/brand/raster/app-icon-dark.png` / `app-icon-maskable.png` for app icons. The Weave signatures are in `packages/brand/weave/`.
- Use warm paper, graphite, petrol showcase panels and small copper accents. Keep ordinary card backgrounds neutral and consistent.
- Use upright Newsreader for editorial headings and Instrument Sans for reading, controls and product UI. Self-host the font files with their OFL licenses (`packages/ui/fonts/`).
- Prioritize a clear main action and useful previews. Use brief native disclosures for optional detail. Place the theme control in the header and keep the footer compact.
- Give actionable elements clear focus styles. Provide keyboard, touch and screen-reader paths for each interaction. Keep a visible static state when reduced motion is enabled.
- Use semantic `--ck-*` variables in shared CSS. Review the component guide at mobile and desktop sizes and in light and dark mode.
- Label demonstrations and product release status accurately. Keep third-party scripts and trackers out of the defaults.
- When a change affects a documented control, workflow or UI API, update the guide and its examples in the same pull request.
