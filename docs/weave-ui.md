# Build with Weave UI

Weave UI provides the workspace of Studio and of the local Site editor, the rendering of Weave pages, and the shared React components, styles and fonts. The design tokens come from `@chouket/weave-tokens`. A Weave project opens and runs locally in Studio.

## Visual identity

The woven W is shared by the engine, the interface library and the editor. The signatures pair the petrol and copper symbol with outlined Instrument Sans. On a dark background, the symbol turns light copper and ivory and the name turns ivory.

| Logo | Light background | Dark background |
| --- | --- | --- |
| Weave | [weave.svg](../packages/brand/weave/weave.svg) | [weave-dark.svg](../packages/brand/weave/weave-dark.svg) |
| Weave UI | [weave-ui.svg](../packages/brand/weave/weave-ui.svg) | [weave-ui-dark.svg](../packages/brand/weave/weave-ui-dark.svg) |
| Weave Studio | [weave-studio.svg](../packages/brand/weave/weave-studio.svg) | [weave-studio-dark.svg](../packages/brand/weave/weave-studio-dark.svg) |
| Symbol | [weave-mark.svg](../packages/brand/weave/weave-mark.svg) | [weave-mark-dark.svg](../packages/brand/weave/weave-mark-dark.svg) |

Each signature and symbol also has a 224-pixel-high PNG copy with the same name, for places that do not accept SVG. The project bars of Studio and of the Site editor show the symbol with a text title.

The square graphite icon is used for the desktop application and the editor tab. The SVG is the source of the 512 × 512 pixel PNG used by Electron. Published pages carry the project's identity. [SVG icon](../packages/brand/weave/weave-studio-icon.svg) · [PNG icon](../packages/brand/weave/weave-studio-icon.png)

These files belong to `@chouket/weave-brand`. The Weave and Chouket names and logos are trademarks and are not covered by the code licenses.

## Try a journey

1. Install Node 26 and run `npm ci` from the repository.
2. Copy the `templates/contact-page` folder into a workspace. Run `npm run studio`, then open that folder with **Open project**.
3. Select **Your message** in **Sections**. In **Interface**, change the heading, the text and the button. In **Preview**, test the submission outcomes and turn on the **Phone preview** switch to check the layout on a narrow screen. With the keyboard, focus the switch and press **Space**.
4. In **Interactions**, check the **Success** and **Failure** outputs. An incomplete draft can be saved and resumed. Publication requires the connections of the flow in use.
5. To reuse a set of sections, choose **Compose a block**. Studio shows the instances that share the definition. **Detach this block** creates a variant you can change separately.

To follow the connections, the tests and the publication step by step, see the [illustrated contact page tutorial](contact-page-tutorial.md).

![Weave Studio in the light theme with the section list, the callback composition and its inspector](screenshots/studio-workspace-light.png)

[See the phone preview turned on in Studio](screenshots/studio-phone-preview.png).

## Design a reusable block

The designer works on the order of sections, the labels, the visible states and the layout at both widths. The developer defines the component, the exposed properties and the behavior in the project. A block used on several pages can have different texts on each page and keep a common structure.

| Surface | What you configure there |
| --- | --- |
| **Interface** | Adding and reordering blocks by drag and drop, properties, compositions and variants. |
| **Interactions** | Blueprint board with pan and zoom, movable cards, and success and failure connections. |
| **Preview** | Desktop or phone rendering and tests of the simulated flows. |
| **Local Site** | Adding and reordering blocks, exposed display settings and publishing a version of the page. |

The draft keeps the layout of the cards in the interaction. Linked sections share that layout. A detached variant gets its own copy.

Use the `templates/callback-request` template to try a TypeScript field and action. Copy the whole folder so the sources come along. The approval, simulation and publication steps are described in the [callback form guide](https://github.com/chouket-be/weave#project-defined-callback-form).

To write your own field, start with the [tutorial on creating a Weave component](create-a-weave-component.md). It covers the two TypeScript entries, the declaration in the project, the connections in Studio and testing the published action.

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

Weave UI shows no fixed text of its own: every visible label, including accessibility labels, comes from the application or from a property whose default value is English. To render a page in French or Dutch, pass `labels` to `Page` and the label properties to `StudioWorkspace`. The [component pages in other languages](/components/ui-locales.html) show the same components with French and Dutch labels.

For an integration test from Site, the local server can send submissions to any HTTP receiver. The server reads the receiver's address and token from its environment, and the published page uses its own version of the project. See the [Site guide](https://github.com/chouket-be/weave#site-demonstration).

## Change the components and check the rendering

The shared controls are available from `@chouket/weave-ui/components`. Look up their imports and signatures in the [API reference](api-reference.md#signatures-and-exports) and in the [component guide](/components/ui.html). The workspace and the presentation of Weave blocks live in `packages/ui`.

Studio and Site share the project bar, the selection rows and the fields. **Phone preview** uses `Switch` in both editors. The cards and fields of `Page` are shared by the preview and the published page. The canvas composes shared cards and controls around the ports and connections that are specific to Weave.

Run the [Electron and browser journeys](https://github.com/chouket-be/weave#verification) again if the layout or the controls change. Check keyboard focus, error and waiting messages, then the light and dark display on desktop and phone.
