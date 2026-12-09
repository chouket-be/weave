# @chouket/weave-ui

## 0.7.0

### Minor Changes

- [#78](https://github.com/chouket-be/weave/pull/78) [`bcd86e9`](https://github.com/chouket-be/weave/commit/bcd86e9974597b65038c0f27da8e3ff9d2a91ac4) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - On a phone, the sticky `ActionBar` (`sticky`, or `divided` in a record) stretches the foundation's `ck-btn` buttons as well as `Button`, alone or in a `form`, and makes them 48 px high. The new `bleed` takes the page's inline padding as a CSS length and lets the bar run to the screen's edges.

- [#78](https://github.com/chouket-be/weave/pull/78) [`094dce0`](https://github.com/chouket-be/weave/commit/094dce0e0fa8b43e451799e14b333c5d81031e56) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - `ConfirmList` and `ConfirmItem` list what a confirmed change will do, one tinted row per effect with a bold label and an optional muted explanation. `Confirm` takes an `href` on `action` or `alternative`, which renders that choice as a link drawn as a button, and `cancelTone="outline"` for a bordered cancel button.

- [#78](https://github.com/chouket-be/weave/pull/78) [`a8d6845`](https://github.com/chouket-be/weave/commit/a8d68456a44a5fdcebd06425a7e78f8560606e12) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - `Link` takes `tone="danger"` for a destructive action drawn as a text link, and a `<button>` with `className="ck-ui-link"` (and `data-tone="danger"`) looks like a link. The danger colour is `--ck-danger`, AA on the page and raised surfaces in both themes.

- [#78](https://github.com/chouket-be/weave/pull/78) [`589b760`](https://github.com/chouket-be/weave/commit/589b7605fda5e29ba3905a3420544391a5485986) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Fields for phones and their help:

  - On a touch screen (`pointer: coarse`), `Input`, `Select`, `Textarea` and `SuggestionField` use 16 px text, so Safari on iOS no longer zooms into them.
  - `Field` takes `help` and `error` with the control's `id`. It shows them under the control and sets the control's `aria-describedby`, and `aria-invalid` for an error.
  - A `Suggestion` takes a `lead`, such as an `Avatar`, shown before its label.

- [#78](https://github.com/chouket-be/weave/pull/78) [`580cbd1`](https://github.com/chouket-be/weave/commit/580cbd19cdff7f422dcb79525bd94ad5fbf4c110) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - `MenuLink` marks take `tone="success"` (`--ck-success`) and `tone="muted"` (`--ck-text-muted`, the default) besides `petrol` and `accent`, so a menu can show each entry in its area's colour. `tone` is now typed `MarkTone`: a value other than these four, which drew nothing before, no longer type-checks.

- [#78](https://github.com/chouket-be/weave/pull/78) [`66b3d1a`](https://github.com/chouket-be/weave/commit/66b3d1a2869ce0b1c49eb3b524dd25878aad984a) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - List rows take `state="paused"` for an item switched off for now: title, meta and side figures are muted. The new `stateLabel` shows the state in words as a muted pill at the end of the row, so it never relies on colour alone.

- [#78](https://github.com/chouket-be/weave/pull/78) [`ba5f321`](https://github.com/chouket-be/weave/commit/ba5f3216044cc9a8f87552bf4c2cac7b79174f00) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - `SplitView` takes `backHref` as an alternative to `onBack`: the back control becomes a link with the same look, which works without JavaScript, opens in a new tab and keeps the browser's history. With `backHref` and no function prop, a server component can render `SplitView` with `detailOpen` read from the URL. Focus still moves when `detailOpen` changes on the client.

### Patch Changes

- Updated dependencies []:
  - @chouket/weave-brand@0.7.0
  - @chouket/weave@0.7.0
  - @chouket/weave-tokens@0.7.0

## 0.6.0

### Patch Changes

- Updated dependencies [[`d2d69be`](https://github.com/chouket-be/weave/commit/d2d69bee0043a1714569252e650b7ef659a6b917)]:
  - @chouket/weave@0.6.0
  - @chouket/weave-brand@0.6.0
  - @chouket/weave-tokens@0.6.0

## 0.5.1

### Patch Changes

- Updated dependencies []:
  - @chouket/weave-brand@0.5.1
  - @chouket/weave@0.5.1
  - @chouket/weave-tokens@0.5.1

## 0.5.0

### Minor Changes

- [#61](https://github.com/chouket-be/weave/pull/61) [`5f6a01c`](https://github.com/chouket-be/weave/commit/5f6a01c515ff68a4448cb36ed7235978fb8432f1) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Project format 4 adds a data model (`data`) and the `list` and `entry` blocks; earlier versions keep opening. Weave UI adds `DataTable` and a `records` property on `Page`. The new `@chouket/weave-server` package runs one project with its records in SQLite, behind a token, and serves a browser client.

- [#61](https://github.com/chouket-be/weave/pull/61) [`e406d9a`](https://github.com/chouket-be/weave/commit/e406d9aa56b22c743d77921cc9e6b1d52cb11436) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Visible change for every application: the primary action is petrol instead of graphite, in both themes. `--ck-primary`, `--ck-primary-hover` and `--ck-primary-text` take petrol values (white text, a darker petrol on hover), so `ck-btn--primary` and the `primary` tone of `Button` follow without a new class or prop. Text and icons that used `--ck-primary` as a foreground (links, outline and ghost buttons, eyebrows) now use `--ck-petrol-ink`, which stays readable in dark mode. A new `--ck-on-accent` token carries the text on the copper accent, and a primary button inside `.ck-showcase` inverts so it never sits petrol on petrol. Applications can drop a local petrol rule for the primary action.

### Patch Changes

- [#61](https://github.com/chouket-be/weave/pull/61) [`19cb246`](https://github.com/chouket-be/weave/commit/19cb246ae275fa878d8b200c4c98d8f37c496f70) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - The documentation header stays on one row on phones: the navigation menu becomes an icon button before the brand, and the search field collapses to an icon button that opens it. `Menu` accepts `buttonLabel`, and `DocumentHeader` accepts a `menu` slot.

- [#61](https://github.com/chouket-be/weave/pull/61) [`2c00553`](https://github.com/chouket-be/weave/commit/2c005538cb5a4c3781c05b293a646faadbd546c9) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Visible change on phones: a list row keeps its side (a time, a status pill, an amount, a button) at the end of the row, on the same line, at every width, instead of moving it under the text below 900 px. The text column gives way: its lines wrap, a `clip` row keeps its ellipsis, and a long title or e-mail no longer widens the page. The side keeps its width, with no wrapping inside a time or a pill, and stays at most 45% of the row.

- [#61](https://github.com/chouket-be/weave/pull/61) [`dfdc481`](https://github.com/chouket-be/weave/commit/dfdc48182110607ecae3a7dde69054ec3f9d5361) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Visible change on phones: `ModuleViews` stays on one line below 900 px, as one full-width segmented control of equal columns. Each label stays on one line with tighter padding and the extra-small text size, and the current view keeps its highlight. There is no new prop.

- [#54](https://github.com/chouket-be/weave/pull/54) [`dcd3c28`](https://github.com/chouket-be/weave/commit/dcd3c28fba6f27c51cceebf148a0c149541623fe) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - The notices no longer mention a noncommercial license: Studio left this repository, and every package is under Apache-2.0 (brand files keep their reserved rights).
- Updated dependencies [[`5f6a01c`](https://github.com/chouket-be/weave/commit/5f6a01c515ff68a4448cb36ed7235978fb8432f1), [`e406d9a`](https://github.com/chouket-be/weave/commit/e406d9aa56b22c743d77921cc9e6b1d52cb11436), [`dcd3c28`](https://github.com/chouket-be/weave/commit/dcd3c28fba6f27c51cceebf148a0c149541623fe)]:
  - @chouket/weave@0.5.0
  - @chouket/weave-brand@0.5.0
  - @chouket/weave-tokens@0.5.0

## 0.4.1

### Patch Changes

- Updated dependencies [[`ac03e60`](https://github.com/chouket-be/weave/commit/ac03e60b205949692e5d9aed5d2648158a4fba37)]:
  - @chouket/weave-brand@0.4.1
  - @chouket/weave@0.4.1
  - @chouket/weave-tokens@0.4.1

## 0.4.0

### Minor Changes

- [#42](https://github.com/chouket-be/weave/pull/42) [`3d73c9e`](https://github.com/chouket-be/weave/commit/3d73c9efff8b5dbd422cd238b0ebbe26512ce211) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - The `ck-btn` primitive gains `ck-btn--danger` and `ck-btn--danger-fill`, drawn from the same tokens as the `danger` and `danger-fill` tones of `Button`, so a server-rendered form button and a React button look alike.

- [#42](https://github.com/chouket-be/weave/pull/42) [`06feb90`](https://github.com/chouket-be/weave/commit/06feb90f7996d8e6f257cb6466574b67a1cb1c11) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - `EmptyState` has one look: a muted, centred line in a `1px dashed` frame. `heading` is now optional and renders a line of text instead of an `h2`, so an empty place no longer adds a heading to the page outline; `children` can carry the line instead, and `actions` sit below it. The Studio start screen uses the same frame.

- [#43](https://github.com/chouket-be/weave/pull/43) [`39b95bd`](https://github.com/chouket-be/weave/commit/39b95bd46c16c73e588a7a14b2898e85ebaf3d76) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Add `NoticeAction`, the one action of a `Notice` (such as "Undo" after moving an item to a bin). It takes the focus when it appears, stays busy and disabled while an async `onAction` runs, and takes its label from its children. `Notice` stays a static component.

- [#42](https://github.com/chouket-be/weave/pull/42) [`d234a48`](https://github.com/chouket-be/weave/commit/d234a483e09f7292d2514062fa5a0b162c56862f) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - `styles.css` now holds the component and rendered-page styles only. It no longer redeclares the tokens, the `@font-face` rules and the global base (`:root`, `body`, `box-sizing`), so an application that loads both gets each rule once. Load `foundation.css` (or `@chouket/weave-tokens/tokens.css` and the fonts) before `styles.css`; an application that loaded `styles.css` alone must add it.

- [#42](https://github.com/chouket-be/weave/pull/42) [`32fc2cf`](https://github.com/chouket-be/weave/commit/32fc2cf9520680499bca26ef241c1c444fb539c3) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Text inside a `.ck-ui` surface is now 16 px by default: `.ck-ui` no longer sets a text size or line height and inherits the body's. Controls that stay compact (buttons, inputs, tabs, menu items, row details, help text) set their size with a size token.

- [#42](https://github.com/chouket-be/weave/pull/42) [`a5c2bfa`](https://github.com/chouket-be/weave/commit/a5c2bfafdaca398c53733421b4e7454e6f59aa3b) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Add `LinkProvider` and `HostLink`. Mounted once, `LinkProvider` gives every link of `ListRow`, `PageHead`, `ModuleViews`, `MonthNav`, `FilterBar`, `MenuLink`, `Tabs`, `Link` and `DocumentHeader` the link component of the host router; without it they stay plain `<a>` elements.

- [#42](https://github.com/chouket-be/weave/pull/42) [`3905b2b`](https://github.com/chouket-be/weave/commit/3905b2bf0790184bc93b6d2682c49652224fcb0f) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Mark the interactive components of `@chouket/weave-ui/components` with `'use client'` and keep the static ones (`PageHead`, `ListRowStatic`, `StatusPill`, `EmptyState`, `DetailList`, `StatTile`, and every component without a hook) free of it, so a React Server Components application can import them from a server component. The entry still exports every component under the same names.

### Patch Changes

- [#42](https://github.com/chouket-be/weave/pull/42) [`f807066`](https://github.com/chouket-be/weave/commit/f80706616ba8385a4dfb0c840023fac8cfb3955c) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Publish each package only after its exact dependencies are visible on npm, and install the published packages from the registry in an empty project right after a release, so `@chouket/weave-ui` can no longer be on npm before `@chouket/weave-brand`.
- Updated dependencies []:
  - @chouket/weave-brand@0.4.0
  - @chouket/weave@0.4.0
  - @chouket/weave-tokens@0.4.0

## 0.3.0

### Minor Changes

- [#20](https://github.com/chouket-be/weave/pull/20) [`1d3478b`](https://github.com/chouket-be/weave/commit/1d3478bef55636afa43f6b5dc0aa081cc9545f2e) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - `DocumentLayout` accepts `status`, shown once beside the brand, and `aside`, a column beside the content from 1200 px such as a table of contents (`null` keeps the column empty). Documentation guides open with their summary under the title, show their table of contents open in that column on wide screens and in a closed disclosure on phones, and every block of an article shares the reading width.

- [#21](https://github.com/chouket-be/weave/pull/21) [`52ac90c`](https://github.com/chouket-be/weave/commit/52ac90c0b65fea0aa0955e9e83e0026c33de08a8) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - `DocumentLayout` links accept a `group`: consecutive links of a group are listed under its title in the sidebar and in the phone menu. `MenuLink` accepts `current`. The documentation sidebar is grouped into Start, Reference, Design system and Upgrade, and each link carries the title of its page.

- [#21](https://github.com/chouket-be/weave/pull/21) [`0e8777b`](https://github.com/chouket-be/weave/commit/0e8777b7bbef04d881b53f04f3006b9b40c9a2e3) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Add `DocumentHeader`, the header of `DocumentLayout` on its own, so a page not built with `DocumentLayout` can share a site's header. `brand.href` makes the brand a link to the home page. `@chouket/weave-ui/documentation` adds `DocumentationSwatches` and `DocumentationTypefaces` for identity specimens. The documentation, the showroom and the component guide now form one site under one Weave header.

- [#21](https://github.com/chouket-be/weave/pull/21) [`058f09d`](https://github.com/chouket-be/weave/commit/058f09da678e4ebabf6b36602bb81069dd9cf7d5) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Add `ThemeSelect`, a System/Light/Dark select with English default labels that applies the theme to `<html>` and remembers it under `themeStorageKey`. On phones, inside a `DocumentLayout` header, its label is kept for screen readers only. The documentation, the showroom and the component guide show it in their header and share the saved choice.

### Patch Changes

- [#19](https://github.com/chouket-be/weave/pull/19) [`1f6ca92`](https://github.com/chouket-be/weave/commit/1f6ca92f5352b477c637f653f1f1498144b060ec) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Set documentation article prose to the reading size (`--ck-font-size-md`, 1.6 line height), keep tables and code blocks compact, and size inline code to match the surrounding text.

- [#21](https://github.com/chouket-be/weave/pull/21) [`53274db`](https://github.com/chouket-be/weave/commit/53274dbdfe46157081c292665c4ad4b36f650b28) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Style documentation search results (`.weave-documentation-results`): each guide link sits above the sentence that holds the searched words.

- [#18](https://github.com/chouket-be/weave/pull/18) [`b84149e`](https://github.com/chouket-be/weave/commit/b84149e24714866a24348ae5688554578a836f7a) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Keep code names whole in documentation tables: `.weave-documentation-table` no longer breaks inline code mid-word in narrow columns.
- Updated dependencies []:
  - @chouket/weave-brand@0.3.0
  - @chouket/weave@0.3.0
  - @chouket/weave-tokens@0.3.0

## 0.2.0

### Minor Changes

- [#5](https://github.com/chouket-be/weave/pull/5) [`af7dbee`](https://github.com/chouket-be/weave/commit/af7dbeeb4f983bcfbba4c54af196661847e27f0a) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Replace the Chouket outline logo with the two-tone Chouket signature and standalone mark. Update its app icons and migrate the documentation and smoke-test imports to the new mark. Remove the archived JPEG masters and the copper orbit and organic wave illustrations from the brand package. The corresponding legacy CSS utilities now use solid surfaces.

  Add versions for dark backgrounds of the Chouket signature and mark and of the Weave, Weave UI and Weave Studio signatures, PNG copies of every signature and symbol, and the SVG sources of the Chouket app icons. `.ck-brandmark--light` and `.ck-brandmark--dark` show the right logo for the theme, and `DocumentLayout` accepts `brand.markDark`.

### Patch Changes

- Updated dependencies [[`af7dbee`](https://github.com/chouket-be/weave/commit/af7dbeeb4f983bcfbba4c54af196661847e27f0a)]:
  - @chouket/weave-brand@0.2.0
  - @chouket/weave@0.2.0
  - @chouket/weave-tokens@0.2.0

## 0.1.0

### Minor Changes

- [#2](https://github.com/chouket-be/weave/pull/2) [`4045723`](https://github.com/chouket-be/weave/commit/4045723fac993eaeff922b1de1815fc25af7d332) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - First public alpha of Weave.

### Patch Changes

- Updated dependencies [[`4045723`](https://github.com/chouket-be/weave/commit/4045723fac993eaeff922b1de1815fc25af7d332)]:
  - @chouket/weave-tokens@0.1.0
  - @chouket/weave@0.1.0
  - @chouket/weave-brand@0.1.0
