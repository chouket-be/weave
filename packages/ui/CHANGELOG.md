# @chouket/weave-ui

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
