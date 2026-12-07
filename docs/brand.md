# Brand identity

Chouket's identity pairs warm paper and graphite with petrol showcase panels and small copper accents. Use an even grid, fine borders and neutral card surfaces. The paper-and-petrol composition and overlapping product previews carry the visual identity.

## Colours

| Colour | Value | Use |
| --- | --- | --- |
| Paper | `#F8F7F3` | Main canvas |
| Graphite | `#202626` | Text and primary actions |
| Petrol | `#175A63` | Frames media in the showcase |
| Copper | `#B25841` | The Chouket logo with petrol, section cues, secondary actions and navigation progress |

In an interface, use the colour roles of the [tokens](tokens.md) rather than these values.

## Typefaces

- **Newsreader** is upright and reserved for editorial headings.
- **Instrument Sans** carries body copy, navigation, buttons and task-oriented product screens.

## Logos

The Chouket signature and mark pair petrol and copper. The files are in `@chouket/weave-brand`.

- Signature: `vector/chouket.svg`
- Mark: `vector/chouket-mark.svg`
- Signature on a dark background: `vector/chouket-dark.svg`
- Mark on a dark background: `vector/chouket-mark-dark.svg`
- PNG copies, 224 pixels high, for places that do not accept SVG such as e-mail or social profiles: `raster/chouket.png`, `raster/chouket-mark.png` and their `-dark` versions
- App and PWA icon: `raster/app-icon-dark.png`
- Maskable app icon, with extra padding for system crops: `raster/app-icon-maskable.png`
- Sources of the two app icons: `vector/app-icon-dark.svg` and `vector/app-icon-maskable.svg`

On a dark background the petrol turns light and the name turns ivory. With `data-theme`, give each image `.ck-brandmark--light` or `.ck-brandmark--dark` so that the right one shows. The app icons are 512 × 512 and show the Chouket mark on graphite.

## Page structure and copy

Make the offer explicit in the heading and present a single primary action. Give exploration a lighter link treatment. Show an interface or project example before optional detail. Give service cards equal treatment and state clearly which examples are demos. Include a product’s real availability status when relevant.

Keep primary navigation and theme in the sticky header. Flag the active section with a copper underline and `aria-current="location"`. Keep the footer compact, with key links, a contact method and return to top.

## Motion

Use the preview stack on wide screens to express depth as the visitor scrolls. Keep labels and the primary action stable. Let cards rise briefly on entrance and give the same preview feedback to hover and visible keyboard focus. Animate native disclosures so the origin of new content is clear. Use a thin line for scroll progress. Avoid continuous decorative effects. Respect the OS reduced-motion preference and preserve static states and navigation cues.

The Chouket and Weave names and logos are trademarks. The files of `@chouket/weave-brand` are not covered by the code licenses: see `TRADEMARKS.md`.
