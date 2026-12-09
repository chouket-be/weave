# @chouket/weave

## 0.7.0

No changes in this release.

## 0.6.0

### Minor Changes

- [#75](https://github.com/chouket-be/weave/pull/75) [`d2d69be`](https://github.com/chouket-be/weave/commit/d2d69bee0043a1714569252e650b7ef659a6b917) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Add screens, links between records and record queries (project format 5). The four packages share one version, so all of them move to the next minor version.

  New:

  - A project keeps its blocks in ordered `screens` (`{ label, blocks }`). Projects of formats 1 to 4 still open and are normalized to version 5: a version 4 project becomes one screen `main`, labelled with the project name, that holds its blocks.
  - `link` fields (`object` names the target, the stored value is the target record's id) and `DataObject.title`, the field that names a record (else its creation date). `recordTitle`, `browseScreen` and `screenPlacements` read them. An object that a link targets cannot be removed, and a record that other records link to cannot be deleted (409, never cascaded).
  - Blocks `browse` (a list with the detail of the chosen record), `record`, `related`, and `link` on `entry`. List options `filter`, `search`, `sort` and `opens`.
  - Server: `GET /api/records/:object/counts`, `GET`, `PUT` and `DELETE /api/records/:object/:id`, and the query parameters `where.<field>`, `q`, `sort`, `limit` and `offset`, run in SQLite. The served app keeps the screen and record in the address.
  - Weave UI: `Page` takes `route`, `onNavigate` and `routeHref` (default `?screen=<id>&record=<id>`) and shows screens as tabs. The new public template `templates/requests` shows contacts, requests and messages.

  Breaking, for projects, hosts of `Page` and users of the engine:

  - `project.blocks` is gone. Read and write `project.screens[id].blocks`. A version 5 input loses a stray top-level `blocks`.
  - `composeBlocks(project, screen, ids, label)` and `detachGroup(project, screen, placement, label)` take a screen identifier after `project`; `detachGroup` finds the placement by its identifier.
  - Every existing `list` block now loads 50 records at a time behind a "Show more" button, newest first: the default sort is `created` descending, where before it showed every record oldest first. To keep the old order, a project sets `sort: { field: "created", direction: "asc" }` on the block.
  - `RecordsAdapter` is now `{ list(object, query?) -> { records, total }, get -> record | null, create, update, remove, counts }`. `list` returns the records and the number of matches before paging.
  - `PageLabels` has new required keys (`screens`, `noScreen`, `emptyScreen`, `all`, `search`, `more`, `chooseRecord`, `recordMissing`, `created`, `edit`, `save`, `cancel`, `delete`, `confirmDelete`, `back`). A host that passes its own `labels` must add them.
  - `GET /api/records/:object` returns at most 100 records by default (`limit` up to 500, with `offset`) and gives the total in the `X-Total-Count` header; the body is still an array. A repeated query parameter is refused with 400, and unknown parameters are ignored.

## 0.5.1

No changes in this release.

## 0.5.0

### Minor Changes

- [#61](https://github.com/chouket-be/weave/pull/61) [`5f6a01c`](https://github.com/chouket-be/weave/commit/5f6a01c515ff68a4448cb36ed7235978fb8432f1) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Project format 4 adds a data model (`data`) and the `list` and `entry` blocks; earlier versions keep opening. Weave UI adds `DataTable` and a `records` property on `Page`. The new `@chouket/weave-server` package runs one project with its records in SQLite, behind a token, and serves a browser client.

- [#61](https://github.com/chouket-be/weave/pull/61) [`e406d9a`](https://github.com/chouket-be/weave/commit/e406d9aa56b22c743d77921cc9e6b1d52cb11436) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Visible change for every application: the primary action is petrol instead of graphite, in both themes. `--ck-primary`, `--ck-primary-hover` and `--ck-primary-text` take petrol values (white text, a darker petrol on hover), so `ck-btn--primary` and the `primary` tone of `Button` follow without a new class or prop. Text and icons that used `--ck-primary` as a foreground (links, outline and ghost buttons, eyebrows) now use `--ck-petrol-ink`, which stays readable in dark mode. A new `--ck-on-accent` token carries the text on the copper accent, and a primary button inside `.ck-showcase` inverts so it never sits petrol on petrol. Applications can drop a local petrol rule for the primary action.

### Patch Changes

- [#54](https://github.com/chouket-be/weave/pull/54) [`dcd3c28`](https://github.com/chouket-be/weave/commit/dcd3c28fba6f27c51cceebf148a0c149541623fe) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - The notices no longer mention a noncommercial license: Studio left this repository, and every package is under Apache-2.0 (brand files keep their reserved rights).

## 0.4.1

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.0

No changes in this release.

## 0.2.0

No changes in this release.

## 0.1.0

### Minor Changes

- [#2](https://github.com/chouket-be/weave/pull/2) [`4045723`](https://github.com/chouket-be/weave/commit/4045723fac993eaeff922b1de1815fc25af7d332) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - First public alpha of Weave.
