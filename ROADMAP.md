# Weave roadmap

Read this alongside [the decisions](DECISIONS.md) and [the Weave UI guide](docs/weave-ui.md).

## Product and first delivery

Weave is Chouket's open-core framework for shipping simple business applications. Weave UI supplies design rules, accessible components and reusable screen compositions. Studio is the desktop editor. Site is the page publishing surface. A developer builds a connected block once. A customer selects it by purpose, edits content and layout, previews and publishes. The contact demonstration delivers submissions to any HTTP receiver through a server adapter.

The first delivery was deliberately narrow. Each row has an observable outcome.

| Milestone | Outcome | State |
| --- | --- | --- |
| Local starter | Open a copy of the contact-page template. Edit and reopen the same versioned project on Linux, macOS or Windows. | Done. |
| Shared UI and runtime | Render the same composition in Studio, the standalone preview and Site. Shared interactions can be reused or detached. | Contact form and text done. |
| Site delivery | Add the form without configuring connections, publish separately from the draft, submit with Studio closed and deliver the request to a receiver. Preserve input after failure. | Local Site demonstration done, tested against a local test receiver. |
| Visual connections | Connect submission, action and feedback in Studio using pointer or keyboard. Save incomplete drafts, reject incomplete publication and reopen v1 projects. | Form interaction canvas and v2 format done. |
| Project code | A developer registers a custom form field and TypeScript action. The receiver gets the chosen callback slot from the page published in Site. | Callback project and compiled publication done. |
| Reusable blocks | Studio composes a callback block and detaches a variant. Site publishes two pages independently and protects the last valid publication. | Compositions and local pages done. |
| Studio workspace | Edit with a project bar, section list, canvas, inspector, shared controls and themes. Protect unsaved edits when switching projects. | Done. |
| Public open core | One public repository for the tokens, components, brand, engine, Studio, Site and documentation, in English, under open-core licenses. | Done in version 0.1.0. |

## Continuing the framework

The contact and callback templates are available for a developer to try the
complete local flow today. A candidate for the next product milestone is a
first reusable record screen. A developer and a designer compose a list,
record and form from the same project, test the interaction at two widths
and save a variant. For a usability pilot, hand the template and guide to a
second pair and verify that they can repeat the workflow independently.
The first application that consumes Weave UI is the visual reference for the
shared components. The contact delivery is the single integration used for
the Site acceptance scenarios.

Weave UI contains the components, styles, fonts and screen patterns, and
`@chouket/weave-tokens` the design tokens. The
[Weave UI guide](docs/weave-ui.md#change-the-components-and-check-the-rendering)
links to the component guide.

Other agreed capabilities to develop incrementally:

- Standard generated records, locally customizable sections and fully composed screens. Reuse business actions across alternate presentations, such as a desktop dialog and a mobile detail page.
- Extend reusable compositions to other screen types and show their consumers before editing shared structure.
- For Site, provide ready-to-use blocks by intent. Give developers control over exposed properties and the fallback when an optional module is unavailable. Publish a page independently or together with its navigation entry when needed.
- Keep a common module version with named extension points. Chouket supplies the first catalog entries, with validated partners later. Hosted/web Studio with sync, the New Project wizard and the full Site builder come later.
- Publish the packages on npm and the documentation site.
- An `npm create weave` starter that creates a project from a template, with the published packages already installed.
- A Studio distribution: signed desktop builds that a designer can install without cloning the repository.
- Later: language packs (en, fr, nl) for default labels, multilingual project content in weave.json, study of automatic translation.

## Open decisions

Site's initial experience (template selection or prepared draft) is open. Puck and Tiptap were research candidates. Their adoption was never agreed.

For the next implementation PR, confirm the relevant roadmap item against current main, preserve older project files, run the checks in the README and record the verified outcome in this table when the milestone lands.
