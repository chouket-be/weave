# Build with Weave UI

Weave UI provides the rendering of Weave pages, the editor workspace and the shared React components, styles and fonts. The design tokens come from `@chouket/weave-tokens`.

## Visual identity

The woven W is shared by the engine, the interface library and the editor. The signatures pair the petrol and copper symbol with outlined Instrument Sans. On a dark background, the symbol turns light copper and ivory and the name turns ivory.

| Logo | Light background | Dark background |
| --- | --- | --- |
| Weave | [weave.svg](../packages/brand/weave/weave.svg) | [weave-dark.svg](../packages/brand/weave/weave-dark.svg) |
| Weave UI | [weave-ui.svg](../packages/brand/weave/weave-ui.svg) | [weave-ui-dark.svg](../packages/brand/weave/weave-ui-dark.svg) |
| Weave Studio | [weave-studio.svg](../packages/brand/weave/weave-studio.svg) | [weave-studio-dark.svg](../packages/brand/weave/weave-studio-dark.svg) |
| Symbol | [weave-mark.svg](../packages/brand/weave/weave-mark.svg) | [weave-mark-dark.svg](../packages/brand/weave/weave-mark-dark.svg) |

Each signature and symbol also has a 224-pixel-high PNG copy with the same name, for places that do not accept SVG. The project bar of the editor workspace shows the symbol with a text title.

The square graphite icon identifies the editor, as an application icon or a browser tab. The SVG is the source of the 512 × 512 pixel PNG. Published pages carry the project's identity. [SVG icon](../packages/brand/weave/weave-studio-icon.svg) · [PNG icon](../packages/brand/weave/weave-studio-icon.png)

These files belong to `@chouket/weave-brand`. The Weave and Chouket names and logos are trademarks and are not covered by the code licenses.

## Design a reusable block

A composition groups text sections and forms under one definition in `weave.json`. Every placement of the composition shares that definition, and a detached variant copies its members and their interactions so it can change separately. The designer works on the order of sections, the labels, the visible states and the layout at both widths. The developer defines the component, the exposed properties and the behavior in the project.

The `templates/callback-request` template shows a composition-ready form with a TypeScript field and action. To write your own field, start with the [tutorial on creating a Weave component](create-a-weave-component.md).

## Render a project in React

| Import | Use |
| --- | --- |
| `@chouket/weave-ui` | `Page` renders the blocks and compositions of a validated project. |
| `@chouket/weave-ui/foundation.css` | Loads the tokens, the fonts, the primitives and the baseline of `body`. Load it first. |
| `@chouket/weave-ui/styles.css` | Loads the Weave UI component styles and the styles of the rendered blocks, nothing else. Load it after `foundation.css`. |
| `@chouket/weave-ui/studio` | `StudioWorkspace` assembles the project bar, the sections, the work area and the inspector. The application supplies the views, the content, the editing state and the labels. |
| `@chouket/weave-ui/components` | Gives access to the Weave UI components to compose the controls and sections of a Weave interface. |

```tsx
import { Page } from "@chouket/weave-ui";
import type { ComponentProps } from "react";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";

type PreviewProps = Pick<ComponentProps<typeof Page>, "project" | "submit">;

export function ProjectPreview({ project, submit }: PreviewProps) {
  return <Page project={project} submit={submit} />;
}
```

`submit` receives the action identifier, the form fields and the block identifier. A resolved promise follows the success connection. A rejected promise follows the failure connection, and the template's flow keeps the input.

A project shows one screen at a time. With two screens or more, `Page` shows them as tabs, the current one marked as the current page. Without a route, the page keeps its own and starts on the first screen. To keep the screen and the chosen record in the address, the host passes two properties:

- `route`: the screen shown and the chosen record, `{ screen, record? }`.
- `onNavigate`: called with the next route when a screen tab, a list row or a link to a record is chosen. The host updates `route`. A host that passes `route` should pass `onNavigate` too, or the page follows the address: after a record is deleted, it loads the address of the list.

Tabs and rows are links, so they open in a new tab. Their address is `?screen=<id>&record=<id>` unless the host passes `routeHref`, a function that turns a route into the address it reads. A project without screens and an empty screen each show a sentence from `labels`.

The `records` property connects the data blocks of a project to its data. It implements `RecordsAdapter`:

| Method | Returns |
| --- | --- |
| `list(object, query?)` | `{ records, total }`: the records that match, as `{ id, values, created }`, and how many match before paging. |
| `get(object, id)` | The record, or `null` when there is none. |
| `create(object, values)`, `update(object, id, values)` | The stored record. |
| `remove(object, id)` | Nothing. |
| `counts(object, field, query?)` | The number of records for each option of a choice field. |

A `RecordQuery` follows the routes of the Weave server:

- `where`: field values to match.
- `q`: text to search in the text fields.
- `sort`: `field` ascending or `-field` descending; `created` is the creation time.
- `limit` and `offset`: the page of records.

A rejected promise carries the message shown to the visitor.

A list block shows its records in a table, newest first unless it sets a sort, 50 at a time with a button for the next ones. Its options add controls above the table:

- `filter`: buttons that narrow the list to one option of a choice field, each with its number of records, after one that shows them all.
- `search`: a search field over the text fields.
- `opens`: each row's first cell links to the record on that screen.

A `link` column shows the title of the record it points to. An entry block shows its confirmation on success. When creating fails, it shows the error message and keeps the input. In entry and edit forms, a `link` field is a select of the target object's records, named by their title.

A browse block shows its list with the same options, and the record chosen in the route beside it from 900 px wide; on a narrower screen the chosen record replaces the list, with a link back to it. Choosing a row calls `onNavigate`. Without a chosen record, or when the record no longer exists, the detail says so. The detail holds the browse block's own blocks:

- `record`: the chosen fields of the record and its creation time. Edit turns them into a form; when saving fails, the form shows the error message and keeps the input. Delete asks for confirmation in place, without a browser dialog; when the server refuses, for example because other records link to this one, its message shows. After a deletion, the page returns to the list with focus on its heading. With `via`, the block shows the record that the chosen one links to, read only, its title linking to the screen that browses that object.
- `related`: the records whose `link` field points to the chosen record, as a table whose rows link to the screen that browses them (`display: "table"`), or as one card per record, oldest first (`display: "stack"`): the last column is the body, the others its title line.
- `entry` with `link`: a form whose link field holds the chosen record and is not shown.

Lists, counts and related blocks reload after any block on the page creates, updates or deletes a record.

Without records, data blocks say the records are not available and entry buttons are disabled. The labels for loading, empty lists, unavailable records, the first choice of a list, the screen tabs, filters, search, paging, the browse detail and the record actions are properties of `labels`.

```tsx
import type { RecordQuery, RecordsAdapter } from "@chouket/weave-ui";

const base = (object: string, id?: string) =>
  `/api/records/${encodeURIComponent(object)}` + (id === undefined ? "" : `/${encodeURIComponent(id)}`);
const params = ({ where = {}, ...rest }: RecordQuery = {}) =>
  new URLSearchParams([
    ...Object.entries(where).map(([key, value]) => [`where.${key}`, value]),
    ...Object.entries(rest).flatMap(([key, value]) => (value === undefined ? [] : [[key, String(value)]])),
  ]);
async function send(path: string, init?: RequestInit) {
  const response = await fetch(path, init);
  if (!response.ok) throw new Error((await response.json()).error);
  return response;
}
const write = (method: string, values: Record<string, string>) => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(values),
});

const records: RecordsAdapter = {
  list: async (object, query) => {
    const response = await send(`${base(object)}?${params(query)}`);
    const records = await response.json();
    const total = response.headers.get("X-Total-Count");
    return { records, total: total === null ? records.length : Number(total) };
  },
  get: async (object, id) => {
    const response = await fetch(base(object, id));
    if (response.status === 404) return null;
    if (!response.ok) throw new Error((await response.json()).error);
    return response.json();
  },
  create: async (object, values) => (await send(base(object), write("POST", values))).json(),
  update: async (object, id, values) => (await send(base(object, id), write("PUT", values))).json(),
  remove: async (object, id) => void (await send(base(object, id), { method: "DELETE" })),
  counts: async (object, field, query) => {
    const search = params(query);
    search.set("field", field);
    return (await send(`${base(object, "counts")}?${search}`)).json();
  },
};
```

A project field renders in a sandboxed frame that loads `./project-field.html` next to the page. Serve a copy of [`public/project-field.html`](https://github.com/chouket-be/weave/blob/main/public/project-field.html) from the Weave repository at that address when a project declares a field.

Weave UI shows no fixed text of its own: every visible label, including accessibility labels, comes from the application or from a property whose default value is English. To render a page in French or Dutch, pass `labels` to `Page` and the label properties to `StudioWorkspace`. The [component pages in other languages](/components/ui-locales.html) show the same components with French and Dutch labels.

## Change the components and check the rendering

The shared controls are available from `@chouket/weave-ui/components`. Look up their imports and signatures in the [API reference](api-reference.md#signatures-and-exports) and in the [component guide](/components/ui.html). The workspace and the presentation of Weave blocks live in `packages/ui`.

The cards and fields of `Page` are shared by every place that renders a project. If the layout or the controls change, run `npm run test:browser` and check keyboard focus, error and waiting messages, then the light and dark display on desktop and phone.
