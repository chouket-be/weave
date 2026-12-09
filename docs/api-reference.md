# API reference

Find the components, functions, types and values exported by Weave. The signatures below are generated from the entry points declared by the repository's packages. The imports work in a Weave checkout with npm workspaces. To write and check a project field and action, follow [Create a Weave component](create-a-weave-component.md).

## Choose an import

| Import | Use |
| --- | --- |
| `@chouket/weave` | Validate `weave.json`, check the connections before publication, walk the blocks of a page and run an interaction. |
| `@chouket/weave/node` | Node only. Read and save projects and JSON, and compile the TypeScript entries of components. `readProject` and `saveProject` validate the project. `readJson` and `saveJson` handle general JSON data. |
| `@chouket/weave-ui` | Render a project in React with `Page`. The application supplies the asynchronous function `submit(action, data, blockId)` and, if needed, its labels. |
| `@chouket/weave-ui/styles.css` | Load the components and the styles of the rendered blocks. It needs `foundation.css` (or `tokens.css` and the fonts) loaded first. |
| `@chouket/weave-ui/foundation.css` | Load the full foundation of a static site: tokens, fonts, primitives, brand styles and baseline styles for `body`. |
| `@chouket/weave-ui/studio.css`, `@chouket/weave-ui/documentation.css` | Add the styles of the editor workspace or of the documentation, after `styles.css`. |
| `@chouket/weave-ui/studio` | Compose the editor workspace with an action bar, a section list, central content and an inspector. |
| `@chouket/weave-ui/components` | Compose the interface with the Weave UI components. |
| `@chouket/weave-ui/documentation` | Present an article, a table, a screenshot and a search form in the documentation. |
| `@chouket/weave-tokens` | Read the design tokens from JavaScript, or load `@chouket/weave-tokens/tokens.css`. |

## Structure of weave.json

| Key | Role |
| --- | --- |
| `version` | Format version. For a new project, use `5`. `validate` normalizes the supported earlier versions (1 to 4) to version 5: a project without `data` gets an empty one, and a version 4 project becomes one screen `main`, labelled with the project name, that holds its blocks. |
| `name` | Name shown in editors. |
| `data` | The data model: objects addressed by a type identifier, each with a `label` and `fields`. A field is addressed by a key that matches `/^[a-z][a-zA-Z0-9_]*$/` and declares a `label`, a `type` and optionally `required`. The types are `text`, `number`, `date` (`YYYY-MM-DD`), `choice` (with its `options`) and `link`, which names its target object in `object` (only for `link`) and stores the id of a record of that object. An object can also set `title`, the key of one of its fields that is not a link: it names a record. Without it, a record is named by its creation date, `YYYY-MM-DD HH:MM` in UTC. |
| `components` | Definitions addressed by identifier. A definition has the type `text`, `form`, `list`, `entry`, `browse`, `record` or `related`, a `label` and an `editable` list. A form can declare `field: { name, entry }`. |
| `actions` | List of actions `{ id, label, entry? }`. The built-in delivery action is `contact.submit`. A TypeScript action declares its `entry` file. |
| `flows` | Interactions addressed by identifier. Each interaction names an action, connections and the feedback texts. `layout` keeps the canvas positions when they are set. |
| `screens` | The pages of the project, in order, addressed by identifier: `{ label, blocks }`. A screen's `blocks` are its placements in render order; `Page` shows one screen at a time. A text block references a definition and holds a heading and a body. A form references a definition and an interaction and holds a heading and a button label. See [Data blocks](#data-blocks). A top-level `blocks` is not part of format 5. |
| `groups` | Definitions of reusable compositions. A `group` placement, in a screen's blocks, references a composition and can override the display properties of its sections. |

### Data blocks

Columns and fields are listed once each, at least one, and must exist in the object. An entry block asks every required field.

| Block | Properties |
| --- | --- |
| `list` | `object`, `columns`, and the list options below. A `link` column shows the title of the record it points to. |
| `entry` | `object`, `fields`, `button`, `confirmation`. With `link`, a link field of the object that takes the chosen record of the enclosing browse; that field is not in `fields`. |
| `browse` | `object`, `columns`, the list options below, and `detail`: the blocks shown for the chosen record, of the types `record`, `related`, `entry` and `text`. A browse cannot be inside a composition, and a screen holds at most one browse: the address `{ screen, record }` names one record per screen. |
| `record` | `object`, `fields`. Without `via`, `object` is the browsed object and the block shows the chosen record. With `via`, a link field of the chosen record, `object` is its target and the block shows the record it points to, read only. |
| `related` | `object`, `link` (a link field of that object that targets the chosen record's object), `columns`, and `display`: `table` or `stack`. The block shows the records of `object` that point to the chosen record. |

The list options of `list` and `browse`:

| Option | Role |
| --- | --- |
| `filter` | The key of a `choice` field: buttons that narrow the list to one option, with the number of records. |
| `search` | `true` adds a search field over the text fields. |
| `sort` | `{ field, direction }`, with `field` a field key other than a `link` field, or `created`, and `direction` `asc` or `desc`. Without it, records come newest first (`created`, descending). |
| `opens` | The identifier of a screen that holds a browse over the same object: a row opens its record there. |

Functions of the engine read these properties:

- `recordTitle`: the title of a record.
- `browseScreen`: the first screen that holds a browse over an object.
- `screenPlacements`: the placements of one screen, in render order.
- `composeBlocks(project, screen, ids, label)` and `detachGroup(project, screen, placement, label)`: take the screen they work on.

The model has two rules about links. An object that a link field targets cannot be removed. Turning a field into or out of `link`, or changing the target of a link, while its object has records is a type change and is refused.

The records themselves are not part of `weave.json`. Weave UI shows them through the `records` property of `Page`, and `@chouket/weave-server` stores them. While an object has records, the model cannot lose it or change the type of one of its fields: a deleted field only hides its values. See [Run an app](run-an-app.md).

### Record routes

`@chouket/weave-server` answers these routes, after sign-in. Errors are JSON, `{ "error": "<message>" }`.

| Route | Answer |
| --- | --- |
| `GET /api/records/:object` | A JSON array of records `{ id, values, created }`, with the number of matching records, before paging, in the `X-Total-Count` header. At most 100 records unless `limit` says otherwise. |
| `POST /api/records/:object` | 201 and the stored record. |
| `GET /api/records/:object/counts?field=<key>` | An object that gives the number of records for each option of the choice field, 0 when there is none. The query parameters of the list narrow the count. 400 when the field is not a choice field. |
| `GET /api/records/:object/:id` | The record. |
| `PUT /api/records/:object/:id` | The replaced record. |
| `DELETE /api/records/:object/:id` | 204. |

The query parameters of the list and of the counts:

| Parameter | Role |
| --- | --- |
| `where.<field>` | Records whose field equals the given value. A `number` field needs a number. |
| `q=<text>` | Records whose text fields contain the text, case-insensitive. `%` and `_` stand for themselves. |
| `sort=<field>` or `sort=-<field>` | Ascending or descending order; `created` is the creation time. |
| `limit=<n>` | At most `n` records: 100 by default, 500 at most. Lists only. |
| `offset=<n>` | Records skipped before the first one. Lists only. |

A repeated parameter is refused with 400, and so is a field that the object does not declare or a number that is not a whole number of at least 0. Unknown parameters are ignored. The server runs these queries in SQLite and binds every value.

| Status | Message |
| --- | --- |
| 400 | `<Field label>: no such record`: a link names no record of its target object. Other 400s name the field or the parameter at fault. |
| 404 | `Unknown object: <object>.` or `No such record.` |
| 409 | `<Object label> is linked from <n> records: it cannot be deleted.` (`1 record` for one). Nothing is cascaded. Saving a model change that loses an object with records or retypes one of its fields also answers 409. |

Two functions check a project:

- `validate` checks the structure of a project, including a draft with missing connections.
- `validatePublication` requires the connections that the forms in use need.

An interaction connects these outputs:

| Output | Leads to |
| --- | --- |
| `submitted` | `action` |
| `success` | `confirmation` or `error` |
| `failure` | `confirmation` or `error` |

The destination decides the text shown and whether the form is reset.

## TypeScript extension contracts

### Custom field

The field entry's default export is a function that receives `{ root, setValue }`.

| Parameter | Role |
| --- | --- |
| `root` | An `HTMLElement` inside the field's frame. |
| `setValue(value: string)` | Passes the value to Weave under the name declared in `field.name`. |

The name starts with a lowercase letter. These names are reserved: `name`, `email`, `message` and `constructor`.

### Project action

The server entry's default export is a function that receives the fields and the context `{ deliverRequest }`. The fields are available under their form names and their values are strings.

`deliverRequest` accepts a contact request with `name`, `email` and `message` and returns a promise. Validate the fields on the server before calling this adapter.

An action that returns normally follows `success`. An exception or a rejected promise follows `failure`.

Both `entry` paths are relative to the project folder and point to `.ts` files. Publication keeps the project and the compiled code used by the page together. To change this code online, republish the page after checking it locally.

## Signatures and exports
