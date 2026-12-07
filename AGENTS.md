# Weave

## Repository

- Use Node 26 and npm workspaces. Check every new dependency version with `npm view`, and record the dependency in `DECISIONS.md`.
- Run `npm run check` before every commit. Run `npm run build:docs` when the documentation or the component guide changes, and the `scripts/verify*.mjs` journeys (with `xvfb-run -a` on Linux) when Studio or Site changes.
- Never name a product or a client that uses Weave, in code, comments, docs, tests or decisions. Write "an application" or "the first consumer".
- Run `npm run check:public` before every push. It reads a private term list outside the repository and must report no private reference.
- Keep everything in English. Weave UI renders no fixed visible text: every label comes from the application or from a property with an English default (`test/ui-literals.test.mjs`).

## Design system

- Use `packages/tokens/source.json` as the canonical source. Run `npm run build:tokens` and commit the regenerated `packages/tokens/dist/` when tokens change.
- Preserve the exact bytes of `packages/brand/masters/` (`SHA256SUMS.txt`). Use `packages/brand/vector/logo-outline.svg` (or `packages/brand/raster/logo-outline.png`) for the Chouket identity, and `packages/brand/raster/app-icon-dark.png` / `app-icon-maskable.png` for app icons. The Weave signatures are in `packages/brand/weave/`.
- Use warm paper, graphite, petrol showcase panels and small copper accents. Keep ordinary card backgrounds neutral and consistent.
- Use upright Newsreader for editorial headings and Instrument Sans for reading, controls and product UI. Self-host the font files with their OFL licenses (`packages/ui/fonts/`).
- Prioritize a clear main action and useful previews. Use brief native disclosures for optional detail. Place the theme control in the header and keep the footer compact.
- Give actionable elements clear focus styles. Provide keyboard, touch and screen-reader paths for each interaction. Keep a visible static state when reduced motion is enabled.
- Use semantic `--ck-*` variables in shared CSS. Review the component guide at mobile and desktop sizes and in light and dark mode.
- Label demonstrations and product release status accurately. Keep third-party scripts and trackers out of the defaults.
- When a change affects a documented control, workflow or UI API, update the guide and its examples in the same pull request.
