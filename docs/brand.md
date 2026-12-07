# Editorial identity

- **Paper** `#F8F7F3` is the main canvas. **Graphite** `#202626` carries text and primary actions.
- **Petrol** `#175A63` frames media in the showcase. **Copper** `#B25841` marks the outline logo, section cues, secondary actions and navigation progress.
- **Newsreader** is upright and reserved for editorial headings. **Instrument Sans** carries body copy, navigation, buttons and task-oriented product screens.
- Use the copper outline mark from `@chouket/weave-brand/vector/logo-outline.svg` (51 × 38 viewBox, `#B25841`) or `@chouket/weave-brand/raster/logo-outline.png` (51 × 38 PNG). For app and PWA icons, use `@chouket/weave-brand/raster/app-icon-dark.png` (512 × 512 on dark ground `#172021`) and `@chouket/weave-brand/raster/app-icon-maskable.png` (512 × 512 on `#172021` with safe-zone padding), both drawn from the vector outline. The master JPEGs in `packages/brand/masters/` remain the untouched historical source art; filled-mark derivatives are retired.
- Use an even grid, fine borders and neutral card surfaces. The paper-and-petrol composition and overlapping product previews carry the visual identity.

## Page structure and copy

Make the offer explicit in the heading and present a single primary action. Give exploration a lighter link treatment. Show an interface or project example before optional detail. Give service cards equal treatment and state clearly which examples are demos. Include a product’s real availability status when relevant.

Keep primary navigation and theme in the sticky header. Flag the active section with a copper underline and `aria-current="location"`. Keep the footer compact, with key links, a contact method and return to top.

## Motion

Use the preview stack on wide screens to express depth as the visitor scrolls. Keep labels and the primary action stable. Let cards rise briefly on entrance and give the same preview feedback to hover and visible keyboard focus. Animate native disclosures so the origin of new content is clear. Use a thin line for scroll progress. Avoid continuous decorative effects. Respect the OS reduced-motion preference and preserve static states and navigation cues.

The Chouket and Weave names and logos are trademarks. The files of `@chouket/weave-brand` are not covered by the code licenses: see `TRADEMARKS.md`.
