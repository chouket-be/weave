# Component patterns

Load tokens and fonts before the component and brand styles. The [showroom](/components/index.html) uses the primitives below. Import the full foundation with `@chouket/weave-ui/foundation.css`.

| Pattern | Classes and feedback |
| --- | --- |
| Main action | `.ck-btn.ck-btn--primary` is a compact petrol button in both themes. Inside a `.ck-showcase` panel it inverts, so it never sits petrol on petrol. |
| Waiting on the user | `.ck-btn.ck-btn--pending` fills with copper for items that wait on a decision (pending proposals, unread changes). Use it sparingly so copper keeps that meaning. |
| Same tones as `Button` | `.ck-btn--secondary`, `--outline`, `--ghost`, `--danger` and `--danger-fill` match the tones of the React `Button`, from the same tokens, so a form button and a React button look alike. |
| Secondary action | `.ck-text-action` uses a copper underline and a visible focus outline. |
| Demo panel | `.ck-showcase` creates the petrol surface. Overlap two previews on wide screens and keep their content readable. |
| Service or project | `.ck-card` uses the same neutral surface across peers. Use `.ck-preview` for an illustrative image. A card with a disclosure gives matching hover and keyboard feedback. |
| Views and tabs | `.ck-tabs` with `.ck-tab` buttons (`aria-selected="true"`) or links (`aria-current="page"`) for a module's views. The current one is petrol (`--ck-showcase`), the colour of Chouket's navigation. Each tab is at least `--ck-layout-tap` high. |
| Status | `.ck-badge.ck-badge--outline` with a tone: `--accent` (needs someone), `--petrol` (in progress), `--success`, `--warning`, `--muted` (closed). Add `--dashed` for “not yet” and `--struck` for “no longer”, so the state never relies on colour alone. |
| Progressive detail | Use `<details class="ck-disclosure"><summary>…</summary>…</details>` with a short list. |
| Active navigation | Use `.ck-section-nav` with `aria-current="location"` on the current link. The showroom demonstrates an animated underline and a static reduced-motion state. |
| Form fields | `.ck-input` (48 px high, rounder corners, the page's text size) suits a static page or a form without React. In a React application use `Field` and `Input`: 44 px high, squarer, 14 px text that becomes 16 px on a touch screen so Safari on iOS does not zoom. Keep one kind per form. |
| Entrance | `.ck-reveal.is-in-view` animates entry. The showroom adds the class via intersection observation. The base card is always visible. |

Use the existing `.ck-field`, `.ck-label` and input classes for forms. Match feedback to the operation and keep validation, success and error states readable without relying on color.
