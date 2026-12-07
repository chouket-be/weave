# Tokens

Make changes in `packages/tokens/source.json`, then run `npm run build:tokens` and `npm run check`, and commit the regenerated `packages/tokens/dist/`. Applications import `@chouket/weave-tokens/tokens.css`, or the token data from `@chouket/weave-tokens`.

Use semantic roles in consumers. `--ck-bg` is the canvas, `--ck-surface` and `--ck-surface-soft` are neutral content surfaces, `--ck-text` and `--ck-text-muted` carry copy, and `--ck-primary` / `--ck-primary-text` style the main action. Pair `--ck-showcase` with `--ck-on-showcase`. `--ck-accent` marks copper cues and `--ck-focus` is reserved for keyboard focus. Put `--ck-scrim` behind modal sheets and overlays, for example on `dialog::backdrop`.

For text and icons in Chouket's two colours on the page, use `--ck-petrol-ink` and `--ck-accent-ink`: they stay readable (4.5:1) on `--ck-bg` and `--ck-surface-raised` in light and dark, where `--ck-showcase` and `--ck-accent` are surfaces. Charts take `--ck-series-in` and `--ck-series-out` for money in and out; the light orange is under 3:1 on the page, so a chart always has its figures beside it (a table or labels). A control on a phone is at least `--ck-layout-tap` (44 px) high.

Typography uses `--ck-font-serif` and `--ck-font-sans` with the font faces loaded by `@chouket/weave-ui/styles.css`. The entrance and disclosure timings are `--ck-duration-entrance` and `--ck-duration-disclosure`. Gate motion with the reduced-motion media query.

The older palette key names remain available for migration. Choose roles instead of pale pink or copper palette values for backgrounds and body copy.
