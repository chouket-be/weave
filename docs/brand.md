# Editorial identity

- **Paper** `#F8F7F3` is the main canvas. **Graphite** `#202626` carries text and primary actions.
- **Petrol** `#175A63` frames media in the showcase. **Copper** `#B25841` carries the Chouket logo with petrol, and marks section cues, secondary actions and navigation progress.
- **Newsreader** is upright and reserved for editorial headings. **Instrument Sans** carries body copy, navigation, buttons and task-oriented product screens.
- For the two-tone Chouket identity, use `@chouket/weave-brand/vector/chouket.svg` (signature) or `@chouket/weave-brand/vector/chouket-mark.svg` (mark). Both pair petrol and copper.
- On a dark background, use `chouket-dark.svg` or `chouket-mark-dark.svg`: the petrol turns light and the name turns ivory. With `data-theme`, give each image `.ck-brandmark--light` or `.ck-brandmark--dark` so that the right one shows.
- Where SVG is not accepted, such as e-mail or social profiles, use the 224-pixel-high PNG copies in `@chouket/weave-brand/raster/`: `chouket.png`, `chouket-mark.png` and their `-dark` versions.
- For app and PWA icons, use `@chouket/weave-brand/raster/app-icon-dark.png` and `@chouket/weave-brand/raster/app-icon-maskable.png`. Both are 512 × 512 and use the Chouket mark on graphite. The maskable icon has extra padding for system crops. Their SVG sources are `vector/app-icon-dark.svg` and `vector/app-icon-maskable.svg`.
- Use an even grid, fine borders and neutral card surfaces. The paper-and-petrol composition and overlapping product previews carry the visual identity.

## Page structure and copy

Make the offer explicit in the heading and present a single primary action. Give exploration a lighter link treatment. Show an interface or project example before optional detail. Give service cards equal treatment and state clearly which examples are demos. Include a product’s real availability status when relevant.

Keep primary navigation and theme in the sticky header. Flag the active section with a copper underline and `aria-current="location"`. Keep the footer compact, with key links, a contact method and return to top.

## Motion

Use the preview stack on wide screens to express depth as the visitor scrolls. Keep labels and the primary action stable. Let cards rise briefly on entrance and give the same preview feedback to hover and visible keyboard focus. Animate native disclosures so the origin of new content is clear. Use a thin line for scroll progress. Avoid continuous decorative effects. Respect the OS reduced-motion preference and preserve static states and navigation cues.

The Chouket and Weave names and logos are trademarks. The files of `@chouket/weave-brand` are not covered by the code licenses: see `TRADEMARKS.md`.
