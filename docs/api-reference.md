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
| `version` | Format version. For a new project, use `4`. `validate` normalizes the supported earlier versions, giving them an empty `data`. |
| `name` | Name shown in editors. |
| `data` | The data model: objects addressed by a type identifier, each with a `label` and `fields`. A field is addressed by a key that matches `/^[a-z][a-zA-Z0-9_]*$/` and declares a `label`, a `type` (`text`, `number`, `date` as `YYYY-MM-DD`, or `choice` with its `options`) and optionally `required`. |
| `components` | Definitions addressed by identifier. A definition has the type `text`, `form`, `list` or `entry`, a `label` and an `editable` list. A form can declare `field: { name, entry }`. |
| `actions` | List of actions `{ id, label, entry? }`. The built-in delivery action is `contact.submit`. A TypeScript action declares its `entry` file. |
| `flows` | Interactions addressed by identifier. Each interaction names an action, connections and the feedback texts. `layout` keeps the canvas positions when they are set. |
| `blocks` | Page placements in render order. A text block references a definition and holds a heading and a body. A form references a definition and an interaction and holds a heading and a button label. A list block names a data `object` and the `columns` to show. An entry block names an `object` and the `fields` to ask, with a `button` label and a `confirmation` text. Columns and fields are listed once each, at least one, and must exist in the object; an entry block asks every required field. |
| `groups` | Definitions of reusable compositions. A `group` placement references a composition and can override the display properties of its sections. |

The records themselves are not part of `weave.json`. Weave UI shows them through the `records` property of `Page`, and `@chouket/weave-server` stores them. While an object has records, the model cannot lose it or change the type of one of its fields: a deleted field only hides its values. See [Run an app](run-an-app.md).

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
