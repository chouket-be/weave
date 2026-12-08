# @chouket/weave-brand

## 0.4.1

### Patch Changes

- [#47](https://github.com/chouket-be/weave/pull/47) [`ac03e60`](https://github.com/chouket-be/weave/commit/ac03e60b205949692e5d9aed5d2648158a4fba37) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Add `chouket-mark-adaptive.svg` and `weave-mark-adaptive.svg`: one SVG whose colours follow the browser theme. Use it as the only `rel="icon"` of a page. Chrome ignores the `media` attribute of icon links and used the last one declared, so a browser in light mode showed the dark-mode icon, invisible on a light tab strip.

## 0.4.0

No changes in this release.

## 0.3.0

No changes in this release.

## 0.2.0

### Minor Changes

- [#5](https://github.com/chouket-be/weave/pull/5) [`af7dbee`](https://github.com/chouket-be/weave/commit/af7dbeeb4f983bcfbba4c54af196661847e27f0a) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Replace the Chouket outline logo with the two-tone Chouket signature and standalone mark. Update its app icons and migrate the documentation and smoke-test imports to the new mark. Remove the archived JPEG masters and the copper orbit and organic wave illustrations from the brand package. The corresponding legacy CSS utilities now use solid surfaces.

  Add versions for dark backgrounds of the Chouket signature and mark and of the Weave, Weave UI and Weave Studio signatures, PNG copies of every signature and symbol, and the SVG sources of the Chouket app icons. `.ck-brandmark--light` and `.ck-brandmark--dark` show the right logo for the theme, and `DocumentLayout` accepts `brand.markDark`.

## 0.1.0

### Minor Changes

- [#2](https://github.com/chouket-be/weave/pull/2) [`4045723`](https://github.com/chouket-be/weave/commit/4045723fac993eaeff922b1de1815fc25af7d332) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - First public alpha of Weave.
