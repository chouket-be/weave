# @chouket/weave-brand

## 0.7.0

No changes in this release.

## 0.6.0

No changes in this release.

## 0.5.1

No changes in this release.

## 0.5.0

### Minor Changes

- [#61](https://github.com/chouket-be/weave/pull/61) [`5f6a01c`](https://github.com/chouket-be/weave/commit/5f6a01c515ff68a4448cb36ed7235978fb8432f1) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Project format 4 adds a data model (`data`) and the `list` and `entry` blocks; earlier versions keep opening. Weave UI adds `DataTable` and a `records` property on `Page`. The new `@chouket/weave-server` package runs one project with its records in SQLite, behind a token, and serves a browser client.

- [#61](https://github.com/chouket-be/weave/pull/61) [`e406d9a`](https://github.com/chouket-be/weave/commit/e406d9aa56b22c743d77921cc9e6b1d52cb11436) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Visible change for every application: the primary action is petrol instead of graphite, in both themes. `--ck-primary`, `--ck-primary-hover` and `--ck-primary-text` take petrol values (white text, a darker petrol on hover), so `ck-btn--primary` and the `primary` tone of `Button` follow without a new class or prop. Text and icons that used `--ck-primary` as a foreground (links, outline and ghost buttons, eyebrows) now use `--ck-petrol-ink`, which stays readable in dark mode. A new `--ck-on-accent` token carries the text on the copper accent, and a primary button inside `.ck-showcase` inverts so it never sits petrol on petrol. Applications can drop a local petrol rule for the primary action.

### Patch Changes

- [#54](https://github.com/chouket-be/weave/pull/54) [`dcd3c28`](https://github.com/chouket-be/weave/commit/dcd3c28fba6f27c51cceebf148a0c149541623fe) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - The notices no longer mention a noncommercial license: Studio left this repository, and every package is under Apache-2.0 (brand files keep their reserved rights).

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
