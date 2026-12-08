# Tokens

Weave's design tokens are CSS custom properties that switch with the light and dark themes. In an application, load them with `@chouket/weave-ui/foundation.css`, which also brings the fonts and the primitives, or alone with `@chouket/weave-tokens/tokens.css`. To read the token data from JavaScript, import `@chouket/weave-tokens`.

Style your interface with the semantic roles below rather than with palette values.

## Colour roles

| Token | Role | Example |
| --- | --- | --- |
| `--ck-bg` | Canvas of the page | Page background |
| `--ck-surface` | Neutral content surface | Card |
| `--ck-surface-soft` | Quieter neutral surface | Table header, inline code |
| `--ck-surface-raised` | Surface of controls above the page | Button, input |
| `--ck-text` | Body copy | Paragraph |
| `--ck-text-muted` | Secondary copy | Help text, lead |
| `--ck-primary` | Background of the main action (petrol) | Primary button |
| `--ck-primary-hover` | Background of the main action on hover | Primary button on hover |
| `--ck-primary-text` | Text of the main action | Primary button label |
| `--ck-on-accent` | Text on the copper accent | Pending button label |
| `--ck-showcase` | Petrol showcase surface | Demo panel |
| `--ck-on-showcase` | Text on the showcase surface | Demo panel caption |
| `--ck-accent` | Copper cue | Section underline |
| `--ck-focus` | Keyboard focus, and nothing else | Focus outline |
| `--ck-scrim` | Layer behind modal sheets and overlays | `dialog::backdrop` |
| `--ck-petrol-ink` | Petrol text and icons on the page | Link, icon |
| `--ck-accent-ink` | Copper text and icons on the page | Eyebrow above a title |
| `--ck-series-in` | Chart series for money in | Bar of income |
| `--ck-series-out` | Chart series for money out | Bar of expenses |

The two ink tokens stay readable (4.5:1) on the page and on raised surfaces in both themes. `--ck-showcase` and `--ck-accent` are surfaces: do not set text in them.

The orange of `--ck-series-out` is under 3:1 on the page, so a chart always shows its figures beside it, in a table or as labels.

## Typography, motion and layout

| Token | Role | Example |
| --- | --- | --- |
| `--ck-font-serif` | Newsreader, for editorial headings | Guide title |
| `--ck-font-sans` | Instrument Sans, for reading and controls | Body text, buttons |
| `--ck-duration-entrance` | Entrance of an element | Card rising into view |
| `--ck-duration-disclosure` | Opening of a disclosure | `details` content |
| `--ck-layout-tap` | Minimum height of a control on a phone (44 px) | Button, menu item |

`@chouket/weave-ui/foundation.css` loads the font faces. Gate every animation with the `prefers-reduced-motion` media query.

## Older names

The older palette key names remain available for migration. Choose roles instead of pale pink or copper palette values for backgrounds and body copy.

To change the tokens of Weave itself, follow [Contribute to Weave](https://github.com/chouket-be/weave/blob/main/CONTRIBUTING.md).
