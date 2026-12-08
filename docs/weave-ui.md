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
- `onNavigate`: called with the next route when a screen tab or a list row is chosen. The host updates `route`.

Tabs and rows are links, so they open in a new tab. Their address is `?screen=<id>&record=<id>` unless the host passes `routeHref`, a function that turns a route into the address it reads. A project without screens and an empty screen each show a sentence from `labels`.

The `records` property connects the list and entry blocks of a project to its data. It implements `RecordsAdapter`:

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

A `link` column shows the title of the record it points to. Lists and counts reload after an entry block on the same page creates a record. An entry block shows its confirmation on success. When creating fails, it shows the error message and keeps the input.

Without records, list blocks say the records are not available and entry buttons are disabled. The labels for loading, empty lists, unavailable records, the first choice of a list, the screen tabs, filters, search and paging are properties of `labels`.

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
