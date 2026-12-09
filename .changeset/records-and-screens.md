---
"@chouket/weave": minor
---

Add screens, links between records and record queries (project format 5). The four packages share one version, so all of them move to the next minor version.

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
