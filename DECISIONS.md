# Weave decisions

D1 to D14 are Weave's own decisions. D15 to D24 come from the former shared design-system repository, renumbered when it was merged into Weave. D25 makes Weave public.

## D1 · Product and delivery · accepted 2026-12-04

Status: accepted, licensing superseded by D25
Scope: Repository and Studio
Reason: Give future Chouket applications a reusable local editor.

Studio is a developer desktop tool for Linux, macOS and Windows. One repository holds the editor, runtime, UI and starter. Start by opening an existing local project. Hosted collaboration, extension distribution and new-project creation follow later.

## D2 · Blocks and presentation · accepted 2026-12-04

Status: accepted
Scope: UI and project format
Reason: Keep visual composition and custom development compatible.

Generated and composed screens share actions and permissions. Phone and desktop may have different navigation. Developers bind interactions, declare editable properties and create or detach shared blocks. A linked block change must identify affected consumers. Customers arrange published block types in Site. Changes beyond supported settings are development work. Generic capabilities can be reused unless exclusivity was agreed.

## D3 · Application integration · accepted 2026-12-04

Status: accepted
Scope: Applications built on Weave
Reason: Preserve permissions across entry points.

An application supplies its own actions and authorization to Weave. Optional modules expose explicit capabilities. Weave checks nothing on the application's behalf: the application checks the current user's rights when an action runs.

## D4 · First integration · accepted 2026-12-04

Status: accepted
Scope: Template and Site demonstration
Reason: Verify one integration end to end.

A contact page demonstrates Studio, Site publication and contact delivery. Site customers edit presentation. The developer supplies behavior, including a fallback or omission when an optional capability is unavailable. Publish each page separately and coordinate publication with navigation when required.

## D5 · Implementation dependencies · 2026-12-04

Status: accepted
Scope: Development dependencies
Reason: Build and verify the desktop and web delivery with a reproducible toolchain.

- React provides reusable view components for Studio and published pages.
- React DOM mounts the shared renderer in the browser and desktop window.
- Electron hosts the local desktop window and native project-folder picker.
- Vite bundles the standalone renderer.
- TypeScript checks the versioned project and renderer interfaces.
- @types/react supplies React component and event types.
- @types/react-dom supplies browser root types.
- Playwright drives native Electron, browser publication and screen captures.
- Prettier formats TypeScript, JavaScript and project data consistently.
- @playwright/test runs the browser tests of the component guide and showroom (`npm run test:browser`), added 2026-12-07.
- @axe-core/playwright checks the accessible structure of those pages in both themes, added 2026-12-07.
- publint 0.3.25 checks that each packed archive is publishable (exports, files, metadata), added 2026-12-07.
- @arethetypeswrong/cli 0.18.5 checks that the types of each packed archive resolve for ESM consumers, added 2026-12-07.
- @changesets/cli 3.1.0 records release notes and versions the four packages together, added 2026-12-07.
- @changesets/changelog-github 2.0.1 writes the changelogs with links to the pull requests of chouket-be/weave, added 2026-12-07.
- wrangler 4.171.1 deploys the documentation site (`dist-site/`) to the Cloudflare Pages project `weave` from the release workflow, added 2026-12-07.
- The install scripts of esbuild and workerd stay blocked (`allowScripts` in `package.json`), decided 2026-12-07: esbuild gets its binary from its platform package, and workerd only serves `wrangler pages dev`, which neither the checks nor the deployment use. Fewer scripts run at install.

## D6 · Trust for local project code · accepted 2026-12-04

Status: accepted
Scope: Studio and project-defined TypeScript
Reason: Let developers inspect a project received from a colleague before allowing its code to run.
References: [Continuing the framework](ROADMAP.md#continuing-the-framework)

Opening a local project reads its declarations so the developer can inspect its blocks and connections. Running project-defined component or action code requires the developer’s explicit approval for that project. An operation that needs the custom code requests approval before execution.

## D7 · Live testing of project actions · accepted 2026-12-04

Status: accepted
Scope: Developer workflow for project-defined actions
Reason: Test the actual action through the same page and Site server used for publication.
References: [Site demonstration](README.md#site-demonstration), [Continuing the framework](ROADMAP.md#continuing-the-framework)

For this milestone, run live tests from a page published in the local Site demonstration. The local Site server executes the action and delivers to a development receiver. Studio uses simulated outcomes for its interaction preview. A live test button in Studio is the fallback when a Site development environment is unavailable.

## D8 · Published project code · accepted 2026-12-04

Status: accepted
Scope: Site publication of project-defined components and actions
Reason: Keep the behavior of a published page stable while developers edit the project.
References: [Site demonstration](README.md#site-demonstration), [Continuing the framework](ROADMAP.md#continuing-the-framework)

Publish the page configuration and the compiled component and action code as one version. Site renders the component and executes the action from that published version until the next successful publication. Apply project edits to the live page through republication.

## D9 · Contact delivery for the custom action milestone · accepted 2026-12-04

Status: accepted
Scope: Integration supplied to the project-defined action in the callback request milestone
Reason: Prove the project extension workflow with one end-to-end integration before adding others.
References: [Continuing the framework](ROADMAP.md#continuing-the-framework), D4

The TypeScript action receives the submitted form fields and a function for delivering a request. Contact delivery is the single integration supplied for this milestone. Site supplies the function through its contact adapter, which posts JSON to the receiver configured on the server, and keeps the receiver's token on the server. The project action validates the preferred callback slot and passes the request to that function.

## D10 · Reusable blocks and independent Site pages · accepted 2026-12-04

Status: accepted
Scope: Studio compositions and local Site publishing
Reason: Reuse the same developer-owned structure and behavior across pages with page-specific display settings.
References: [Continuing the framework](ROADMAP.md#continuing-the-framework), D2, D4, D8

A placement references a shared composition of text and form blocks. Studio identifies the placements that share a definition before editing it. Detaching copies its members and their interactions. Site places a composition as a unit, exposes its members’ approved display properties and lists the local pages that publish its definition. Each page publishes an independent snapshot of its chosen composition, connections and compiled code.

## D11 · Chouket UI in the Studio workspace · accepted 2026-12-05

Status: accepted, source location superseded by D25
Scope: Weave Studio and `@chouket/weave-ui`
Reason: Use the shared visual reference in a complete editing workflow and prove the shared components in a second application.

The shared components, styles and semantic tokens are common to Chouket applications. Weave UI owns the Studio workspace with its project bar, section list, canvas and inspector. Studio is the pilot for the shared controls. A workspace stylesheet applies the editor layout to Studio and the public renderer uses its existing page presentation.

The first application that consumes the shared components provided their visual reference. Weave projects open and preview locally in Studio.

## D12 · Chouket UI across Weave surfaces · accepted 2026-12-05

Status: accepted
Scope: Studio, local Site editor and `@chouket/weave-ui`
Reason: Use the shared component reference to replace app-specific control and presentation styles.
References: D11

Studio and the local Site editor compose the same workspace. Each supplies
the views, commands, inspector and state for its editing flow. Weave keeps
the graph geometry, ports and connections and composes its node content
with shared components. The same renderer supplies Studio previews and
published pages. Its form styles and feedback use the shared components.

## D13 · Direct manipulation of blocks and connections · accepted 2026-12-05

Status: accepted
Scope: Studio, local Site editor and interaction presentation
Reason: Let editors place page blocks and adjust a connection map directly.
References: D4, D10, D12

Studio and Site use the same insertion and reordering rules for placements.
Compositions move as one placement. The keyboard controls use the same
reordering rules. The blueprint camera belongs to the editor session.
A draft can store optional card offsets in its interaction while retaining
the default arrangement for older projects. A detached variant copies the
offsets. The execution engine resolves the recorded connections.

## D14 · Shared identity for Weave products · accepted 2026-12-05

Status: accepted
Scope: Weave, Weave UI and Weave Studio branding
Reason: Make the framework, its UI package and its editor recognizable as one family.
References: [Weave UI identity](docs/weave-ui.md#visual-identity), D12

Weave owns the woven W and its three signatures. Studio and the Site editor
display the symbol in their workspace. The graphite icon identifies the
desktop app and editor tab. Published pages carry the project's identity.

## D15 · Shared application foundation · accepted 2026-12-04

Status: accepted
Scope: Weave UI components and shared application tokens
Reason: Share a proven application UI across Chouket applications while keeping the design system canonical.

The first component slice uses the visual reference of the first consumer and the existing theme, typography and color values in `packages/tokens/source.json`. The current-view and status roles needed by the first consumer alias the existing semantic colors. Generate the distributed tokens from the canonical source and verify each role in both modes.

## D16 · Studio pilot components · accepted 2026-12-04

Status: accepted
Scope: First React component set
Reason: Validate the shared framework in a real Chouket editor before migrating other consumers.

Begin with actions, fields, view selection, status, notices and empty states. React and React DOM render the browser specimens. Vite serves them for Playwright. TypeScript verifies the exported components, and Axe checks the specimens' accessible structure in both modes.

## D17 · Shared modal confirmations · accepted 2026-12-05

Status: accepted
Scope: Weave UI components
Reason: Share one confirmation pattern, first used by the Studio project-opening flow.

Use the native modal dialog for keyboard focus and the inert background.
Confirm places cancellation first and the main action last, with an optional
alternative and support for actions that complete asynchronously.

## D18 · Shared switch · accepted 2026-12-05

Status: accepted
Scope: Weave UI components
Reason: Share an access switch across Chouket applications.

Keep the track and thumb dimensions of the reference design with a minimum 44 px hit area. A
native button exposes the switch state with a stable accessible name. The
caller owns the checked state and any access rules. In dark mode the off
thumb uses a dark foreground against the neutral track for contrast.

## D19 · Shared controls and feedback · accepted 2026-12-05

Status: accepted
Scope: Weave UI components
Reason: Share the common icons, navigation and activity indicators.

Icon glyphs are decorative and icon-only buttons supply a stable accessible
name. Tabs between pages are links with `aria-current`. Progress exposes the
percentage and Pending receives its state from the application.

## D20 · Shared record surfaces · accepted 2026-12-05

Status: accepted
Scope: Weave UI components
Reason: Share the layouts for linked, selectable and read-only records.

Keep rows as native links, buttons or static content. Record details and
metrics wrap to the available space. ScrollBox brings the current row into
its own desktop viewport and uses normal page flow on phones.

## D21 · Shared page composition · accepted 2026-12-05

Status: accepted
Scope: Weave UI components
Reason: Share the page head, actions, menu and form choices used by application modules.

Use native navigation and form controls. A menu is a disclosure of links
and buttons. The application supplies the navigation key and the height of
any fixed bottom bar. Set the mobile breakpoint between 899 and 900 pixels.

## D22 · Component documentation · accepted 2026-12-05

Status: accepted, language superseded by D25
Scope: Component guide, live patterns and component reference
Reason: Give designers and developers a way to discover and reuse components in their own applications.

TypeScript emits the component declarations from the public entry, and the
repository check verifies that the saved reference matches.

The guide describes when to use each public component and helper. A
type-checked module example shows how an application composes its own
component and supplies state and actions. Its downloadable files come from
the source used in the live example.

## D23 · Shared list and form patterns · accepted 2026-12-05

Status: accepted
Scope: Weave UI components and their developer guide
Reason: Make the adaptive list and record, counted filters, suggestions and file controls reusable.
References: [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)

The split view follows the shared viewport breakpoint and keeps pane state.
Filters stay native links. Suggestions maintain DOM focus in the text input
while the keyboard moves through the list. The file picker and form reset
stay native. Applications own routes, queries, record selection and uploads.

## D24 · Documentation composed with the components · accepted 2026-12-05

Status: accepted
Scope: Weave UI components and the component reference page
Reason: Use the documentation as the first complete screen built from the public components.

The page owns its words, sample data and navigation state. The public
components own the markup and styling from the page frame through the
live examples. The reference uses the same filter and adaptive detail
components as other consumers. Component links address the detail pane,
and the mobile back action restores the list and its focus.

## D25 · Public open-core Weave · accepted 2026-12-07

Status: accepted, Studio, Site and licenses superseded by D29
Scope: Whole repository
Reason: Keep one place for Chouket's identity and UI/UX, offer developers a framework built for simplicity, and show the work publicly.
References: D1, D11, D22

- **One repository.** The design tokens (`@chouket/weave-tokens`), the components, styles and fonts (`@chouket/weave-ui`), the engine (`@chouket/weave`), the logos (`@chouket/weave-brand`), Studio, Site, the documentation and the templates live in this repository. It is the only source; no copy is maintained elsewhere.
- **Open-core licenses.** Apache-2.0 covers the repository, except `apps/studio/`, which is under PolyForm Noncommercial 1.0.0. The Weave and Chouket names and logos are trademarks: the files of `packages/brand/` are excluded from the Apache license (`TRADEMARKS.md`, `NOTICE`). The fonts keep their OFL licenses.
- **English.** Code, documentation, Studio, Site and templates are in English. Weave names no application that uses it.
- **Internationalization by the application.** Weave UI renders no fixed visible text: every label, including accessibility labels, comes from the application or from a property with an English default. A static test rejects literal text in `packages/ui`, and the component pages in other languages render the components in French and Dutch.
- **Publication without private history.** The public repository starts from a single initial commit built from the cleaned tree. Before every push, `npm run check:public` refuses private references, using a term list kept outside the repository.

## D26 · Public npm release · accepted 2026-12-07

Status: accepted
Scope: `packages/`, `.changeset/`, `.github/workflows/`, `apps/docs/`, `scripts/`
Reason: Let developers install Weave from npm with verifiable archives, release without a token to protect, and publish the documentation with each release.
References: D25, `RELEASING.md`

- **Fixed versions.** `@chouket/weave-tokens`, `@chouket/weave-brand`, `@chouket/weave` and `@chouket/weave-ui` always share one version, managed by Changesets (`fixed` group). A pull request that changes a package adds a note; CI refuses it otherwise.
- **0.x alpha.** Releases are `0.x` and labeled alpha in the documentation; a minor version may break the API. The first real release is `0.1.0`.
- **Name reservation.** The four names are first published by hand as `0.0.0` placeholders, because npm links a trusted publisher only to an existing package: "The package you're configuring must already exist on the npm registry" (npm-trust, npm CLI v11 documentation). The workflow never publishes `0.0.0`, and the placeholders are deprecated once `0.1.0` is out.
- **Trusted publishing.** The `Release` workflow publishes from GitHub Actions with OpenID Connect: no npm token exists. npm documents that trusted publishing "requires npm CLI version 11.5.1 or later and Node version 22.14.0 or higher"; Node 26 ships a recent enough npm, and the publish job checks it. The job needs `id-token: write`, and the trusted publisher names the workflow file exactly (`release.yml`, case-sensitive). Provenance is generated automatically with trusted publishing from a public repository, so every version carries a provenance statement. `setup-node` gets no `registry-url` and no `NODE_AUTH_TOKEN`: npm "uses OIDC before falling back to traditional tokens", and an empty token in a generated `.npmrc` is undocumented.
- **No manual approval.** The trusted publisher is linked with `npm trust github … --allow-publish`, so merging "Version packages" publishes directly (`stagedPublishing: false`). Since 2026-09-03, new trusted publisher configurations default to stage-only, hence the explicit flag.
- **Mandatory local preflight.** Before merging "Version packages", the maintainer runs `npm run release:preflight`: it scans the exact archives for private references, with a term list kept outside the repository, and for secrets. It cannot run in CI, where the list is absent.
- **Vite library mode instead of tsdown.** JavaScript and CSS are built by Vite in library mode, declarations by `tsc --emitDeclarationOnly`. tsdown would add a dependency, and its declaration generator relies on the TypeScript JavaScript API, which the native TypeScript 7 may not offer. A trial with TypeScript 7.0.2 emitted the declarations of Weave UI and of the engine with `allowJs` and no error, so no `.mjs` file had to be converted.
- **Standalone CSS.** `@chouket/weave-ui/foundation.css` bundles the tokens, the fonts and the icons it uses, so it works without a bundler; `@chouket/weave-ui/styles.css` holds the components and the rendered-page styles only and is loaded after it (decided 2026-12-08: one place for each rule). The published entries are `styles.css`, `foundation.css`, `studio.css` and `documentation.css`.
- **`@chouket/weave/node`.** The engine's main entry runs in the browser; reading and saving project files and compiling TypeScript entries live in the separate `@chouket/weave/node` entry.
- **Documentation at `weave.chouket.be/docs`.** The documentation and the component guide are served under `/docs/` from the Cloudflare Pages project `weave`; the site root redirects there for now. It is deployed only after a successful publish, or by a manual run of the workflow for a documentation fix.
- **Dependencies first, then a registry install.** `scripts/release-publish.mjs` publishes the packages one at a time in dependency order and waits for each version to be visible on npm before the next; `scripts/verify-registry.mjs` then installs the published packages from the registry into an empty project and fails the release if it cannot. Decided 2026-12-08, after `@chouket/weave-ui@0.2.0` was on npm before `@chouket/weave-brand@0.2.0` (`npm error notarget` for a while).
- **Platform checks after merge.** `Weave checks` runs on Linux for a pull request, and on Linux, macOS and Windows after a merge to `main` or on a manual run, added 2026-12-08. macOS runners queue for long and cost more, and a pull request was waiting on them; the publish job runs on Linux. A newer push cancels the older checks of the same pull request, and a branch push without a pull request runs nothing. Before merging "Version packages", the maintainer checks that the last run on `main` passed on the three systems.
- **Pinned actions.** Every GitHub action is pinned by commit SHA, with its version in a comment. `changesets/action` v2.1.2 offers no input for the pull request body, so the pre-merge checklist lives in `RELEASING.md`.

## D27 · Reading size of the documentation · accepted 2026-12-07

Status: accepted
Scope: `packages/ui/documentation.css`, `apps/docs/`
Reason: Guides are read at length; the 14 px product body size and the display title made them hard to read.
References: issue #9

- **Reading size.** `.weave-documentation-article` sets its prose to `--ck-font-size-md` with a 1.6 line height. The `--ck-font-size-sm` token stays the body size of product screens; only the documentation article overrides it.
- **Compact reference material.** Documentation tables and code blocks keep `--ck-font-size-sm`, and inline code is set at `0.9em` so it matches the words around it.
- **Landmark titles.** Every documentation page, the home page included, uses the regular `PageHead` title (`--ck-font-size-3xl`) instead of the editorial display size, which stays for showcase pages.

## D28 · One documentation site · accepted 2026-12-07

Status: accepted, starting point superseded by D29
Scope: `apps/docs/`, `packages/ui/` (`DocumentHeader`, documentation specimens)
Reason: The documentation, the showroom and the component guide were three sites with three headers and four names for one product.
References: issue #15, D26

- **One site, one name.** Every page under `/docs/` shows the same Weave header: the brand links to the home page, with the version, the search and the theme control. The product is called Weave, and its component library Weave UI; "Chouket UI" and "Chouket Design System" are no longer used as names.
- **Merged, not linked.** The component guide, the showroom and the components in other languages are entries of the "Design system" group of the documentation navigation, under the titles Component guide, Showroom and Components in other languages. The guide and the localized page use `DocumentLayout`; the static showroom mounts `DocumentHeader` as a React island and keeps its own section bar below it.
- **Identity specimens in Brand.** The Brand guide shows the swatches and typefaces with `DocumentationSwatches` and `DocumentationTypefaces`; the swatch colours come from `@chouket/weave-tokens`, and a test keeps the Markdown table equal to them.
- **One starting point.** The home page offers one main action, "Start with your first project", then three paths (Build pages, Look up the API, Design system) built from the navigation groups.
- **Out of scope.** The product example (`components/app.html`) shows an application screen and keeps its own header. The primitives page (`components/ui-primitives.html`) is a test fixture.

## D29 · Studio leaves the public repository; Site is removed · accepted 2026-12-08

Status: accepted
Scope: Whole repository
Reason: Studio becomes a commercial builder for data applications, developed in private. Site, the local publishing demonstration, is no longer wanted.
References: D11, D25, D28

- **Public.** The design tokens, Weave UI (including the editor workspace, `@chouket/weave-ui/studio`), the brand, the engine and the project format, the documentation and the example templates stay in this repository. An application made with Studio must stay runnable without a subscription.
- **Private.** The Studio editor moves to a private repository that consumes the published packages. A hosted data store and premium connectors will live there too.
- **Site removed.** `apps/site`, its template and its journeys are deleted, not moved. Until the engine can run an application, nothing in this repository executes a project's action; Studio previews keep simulating outcomes.
- **License.** Every file except the brand assets and the fonts is under Apache-2.0. The noncommercial license covered only Studio and left with it.
- **Documentation.** The two Studio and Site walkthroughs are removed. The home's main action opens the Weave UI guide; "Create a Weave component" checks a field and an action with the engine.
- **Project field frame.** A page that renders a project field serves `public/project-field.html` next to it; the guide documents it.

## D30 · Data model and Weave server · accepted 2026-12-08

Status: accepted, session expiry added 2026-12-08
Scope: `packages/runtime/`, `packages/ui/`, `packages/server/`, `templates/bookings/`, `docs/`
Reason: A project could describe pages and forms but not the records an application keeps. Applications need a data model in the project and a small server that stores records, so that an application stays runnable without a subscription (D29).
References: D25, D26, D29

- **Format 4.** A project gains `data`: objects addressed by a type identifier, each with a `label` and `fields`. Versions 1 to 3 keep opening and are normalized to version 4 with `data: {}`. New block types `list` (an `object` and its `columns`) and `entry` (an `object`, its `fields`, a `button` and a `confirmation`) read and write the records; a connection to an unknown object or field, an empty or repeated list of keys, or an entry that leaves out a required field is refused.
- **Fields.** A field is addressed by a stable key matching `/^[a-z][a-zA-Z0-9_]*$/`, distinct from its label. The types are `text`, `number`, `date` (`YYYY-MM-DD`) and `choice` (one of its `options`). A field can be `required`. `validateRecord` checks a record against its object: an unknown key is named by its key, and a `number` is accepted as a number or a numeric string, since forms send strings.
- **Model changes while records exist.** Renaming labels is free. Deleting a field hides its values without erasing them. Deleting an object type that has records, or changing a field's type while its object has records, is refused (`modelChangeIssue`; the server answers 409). The record store remembers the type of every field key of every object, so a deleted field added back under the same key with another type is refused too. These checks apply to saves through the server's API; hand edits to `weave.json` bypass them.
- **Weave UI.** `DataTable` and the `list` and `entry` blocks render the records; `Page` takes a `records` adapter (`RecordsAdapter`) that lists and creates them, so the application chooses where records live. Every new visible text is a `PageLabels` key with an English default.
- **A separate package.** `@chouket/weave-server` runs one project. It is separate from the engine because it builds on both the engine and Weave UI: its browser client is built from Weave UI at build time and bundled, so `@chouket/weave-ui`, `react` and `react-dom` are development dependencies, and the only runtime dependency is `@chouket/weave`. It joins the fixed version group (D26) and its first release is a minor version, since the format changes.
- **No new third-party dependency.** The record store is SQLite through `node:sqlite`; HTTP is `node:http`. The server never runs the project's TypeScript.
- **One project per process.** The preview and the running app share one store.
- **Security rules.** The server listens on `127.0.0.1` unless told otherwise. It requires a token of at least 32 characters, read from `WEAVE_TOKEN` and never from the command line, and compares tokens in constant time. The API accepts `Authorization: Bearer <token>` or a session cookie; any `/api/*` request without credentials is refused with 401 before routing or reading a body, and only sign-in is open. The session cookie is `HttpOnly`, `SameSite=Strict`, `Path=/`, and `Secure` when a trusted HTTPS edge reported the request over HTTPS (`trustProxy` and `X-Forwarded-Proto: https`; changed in D32). Sessions live in memory, only as hashes, and end when the visitor signs out or the server restarts, after 12 hours without an authenticated request, or 7 days after sign-in even when they stay in use; a bearer request never opens or extends a session. The cookie carries `Max-Age=604800` (7 days), so closing the browser does not end the session. (Expiry added on 2026-12-08 in a patch release; the first version had none.) Request bodies are JSON only, at most 1 MiB, enforced while reading. After refusing a body it has not read, the server still reads and drops up to 4 MiB more for at most 2 seconds before closing, so a client still sending gets the answer instead of a reset; a client sending beyond that is cut off, and a declared length beyond 4 MiB is not waited for. In the browser client, a `<meta>` tag in the client page sets a strict policy: `default-src 'self'`, `style-src 'self' 'unsafe-inline'`, `connect-src 'self'`, `object-src 'none'` and `base-uri 'none'`. TLS is the job of the HTTPS edge in front of the server.

## D31 · Screens, links and record queries · accepted 2026-12-09

Status: accepted
Scope: `packages/runtime/`, `packages/ui/`, `packages/server/`, `templates/requests/`, `docs/`
Reason: D30 gave a project records but only a flat list of blocks, no relation between objects, and a record list that returned every record. An application with several related objects (contacts, their requests, the messages of a request) needs screens to navigate, links between records, and queries that stay fast as the records grow. The first consumer of these features is an application built on Weave; the engine, the server and Weave UI stay general.
References: D29, D30

- **Format 5.** A project keeps its blocks in ordered `screens`, each `{ label, blocks }`, instead of a top-level `blocks`. Versions 1 to 4 keep opening and are normalized to version 5: a version 4 project becomes one screen `main`, labelled with the project name, that holds its blocks. A version 5 input loses a stray top-level `blocks`. Compositions take the screen they work on: `composeBlocks(project, screen, ids, label)` and `detachGroup(project, screen, placement, label)`.
- **Link fields and titles.** A field of type `link` names its target object in `object` (only and always for `link`) and stores the target record's id. The server refuses a value that names no record of the target (400, "<Field label>: no such record"). An object may name one of its fields, not a link, in `title`; it names a record. Without `title`, a record is named by its creation date, `YYYY-MM-DD HH:MM` in UTC (`recordTitle`).
- **Model rules.** An object that a link field targets cannot be removed, and `validate` refuses a project that does it. Turning a field into or out of `link`, or changing its target, while the object has records is a type change and is refused like the others (D30).
- **Blocks.** `browse` shows a list and, beside it, the detail of the chosen record, made of `record`, `related`, `entry` and `text` blocks. `record` shows chosen fields (`via` follows a link and shows the linked record). `related` shows the records that link to the chosen one (`link`, `columns`, `display` as a table or a stack). `entry` takes `link` to fill a link field from the chosen record. Lists and browses take `filter` (a choice field), `search`, `sort` (a field or `created`, newest first by default) and `opens` (a screen that holds a browse over the same object). A browse cannot be part of a composition, and a screen holds at most one browse, since the address `{ screen, record }` names one record per screen. An entry's link field is never in its `fields`.
- **Deletion is refused, not cascaded.** Deleting a record that other records link to answers 409 with the object's label and the number of linking records. Nothing is deleted behind the user's back; the user removes or reassigns the linking records first.
- **Queries run in SQLite.** The server filters, searches, sorts and pages in SQL, with `json_extract` over the stored values. Values are always bound as parameters. A field name reaches the SQL only after it is found among the object's declared fields (and matches the key pattern), so a request cannot name a column of its own. The server still never runs project code.
- **An array body and a total in a header.** `GET /api/records/:object` keeps its array body, so existing clients keep working, and gives the number of matching records in `X-Total-Count`. It returns at most 100 records by default; `limit` goes up to 500, with `offset`. `where.<field>`, `q` (the text fields, case-insensitive, `%` and `_` literal) and `sort` narrow and order the list. `GET /api/records/:object/counts?field=` counts the records for each option of a choice field, with 0 for an option that has none. A repeated parameter is refused (400); unknown parameters are ignored. `GET`, `PUT` and `DELETE /api/records/:object/:id` read, replace and delete one record.
- **Routes belong to the host.** `Page` does not own the address. The host passes `route` (`{ screen, record? }`) and `onNavigate`, and may pass `routeHref` to build links; the default is `?screen=<id>&record=<id>`. Without a route, `Page` keeps its own and starts on the first screen. The served app keeps the route in the address and in the browser history. This lets an application use its own router while links still open in a new tab.
- **A breaking release.** `RecordsAdapter` is `{ list(object, query?) -> { records, total }, get, create, update, remove, counts }`, and `PageLabels` has new required keys. The release is a minor version, in the fixed group (D26); the changeset names every break.

## D32 · Security hardening pass · accepted 2026-12-09

Status: accepted
Scope: `packages/server/`, `packages/ui/`, `.github/`, `apps/docs/`, `docs/`, `.gitignore`, `package.json`
Reason: A red/blue audit of the public repository found no leaked secret, but several places where a client-supplied value or a future mistake could weaken the server or the deployed documentation.
References: D30, D31

- **Local material cannot be committed by accident.** `.env.*` (except `.env.example`), `*.sqlite`, `design-review/` and `.superpowers/` are ignored.
- **CI fails on vulnerable dependencies.** `npm audit --audit-level=moderate` runs in the checks workflow, and Dependabot opens weekly npm update pull requests.
- **The publish job checks out without credentials** (`persist-credentials: false`); it never pushes. `fsevents` joins `esbuild` and `workerd` in `allowScripts`.
- **The session cookie no longer trusts a client header.** `Secure` is set only when the operator declared a trusted HTTPS edge (`trustProxy: true`, or `WEAVE_TRUST_PROXY=1` on the CLI), which must overwrite `X-Forwarded-Proto`. Wrong sign-ins are throttled per remote address (429 after 10 in 10 minutes) and always take the same 250 ms delay, so a wrong token cannot be told apart by timing; the right token still signs in at once.
- **Every response carries framing headers.** `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin` join `nosniff` and `Referrer-Policy`, because a `<meta>` policy cannot set `frame-ancestors`.
- **Links render safe targets only.** `HostLink` drops the `href` of a target that is not relative or `http:`, `https:`, `mailto:` or `tel:`, so a project-driven link cannot become `javascript:`.
- **The deployed documentation sends security headers.** The site root ships a `_headers` file (CSP with `script-src 'self'` and `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`); the theme script moved to an external `theme.js` and assets are never inlined, so the policy needs no inline script.

## D33 · Security hardening pass 2 · accepted 2026-12-09

Status: accepted
Scope: `packages/ui/`, `packages/server/`, `.github/`, `apps/docs/`, `.gitignore`, `SECURITY.md`, `test/`
Reason: The second red/blue pass confirmed the pass-1 fixes (D32) and found bypasses and gaps: control characters in link schemes, unthrottled bearer guessing, unbounded throttle state, missing SQLite sidecars in `.gitignore`, missing job timeouts in the release workflow.
References: D32

- **`safeUrl` reads the scheme on the normalized target.** Browsers strip leading control characters and spaces and remove tab/LF/CR anywhere in a URL, so `"java\tscript:…"` is a `javascript:` URL; the check now runs after that normalization and refuses it. `HostLink` is unchanged: an unsafe target renders without an `href`.
- **Wrong bearer tokens are throttled like wrong sign-in tokens.** The same token guards every `/api/*` route, so a failed `Authorization: Bearer` is counted per remote address (429 after 100 in 10 minutes, against 10 for `POST /api/session`) and always takes the same 250 ms delay. Addresses are keyed with IPv4-mapped IPv6 normalized, and the failure map sweeps expired entries past 10 000 addresses.
- **`.gitignore` covers the SQLite sidecars and wrangler local secrets**: `*.sqlite-wal`, `*.sqlite-shm`, `*.sqlite-journal`, `*.db`, `.dev.vars`, `.dev.vars.*`.
- **Every release job has a timeout** (10/60/20 minutes) and the `version` job also checks out with `persist-credentials: false` — the "Version packages" pull request is opened through the API, not with the checkout's credential. `npm audit --audit-level=moderate` runs in the `publish` job, since the bot-opened "Version packages" pull request skips the checks workflow.
- **The deployed documentation sends `Strict-Transport-Security`** (one year, no `includeSubDomains`, since other subdomains are not ours to pin) alongside the pass-1 headers.
- **`SECURITY.md`** points vulnerability reports to GitHub private vulnerability reporting; `.github/CODEOWNERS` routes the workflows, the server, the site headers and this file to the owner. `npm audit --audit-level=moderate` is the chosen bar (moderate and above fail CI).

Owner-side items the repository cannot express (secret scanning and push protection on GitHub, branch protection on `main`, required reviewers on the `npm-release` environment, and a history purge of the removed Studio/Site code, the old plans and the session-link trailers in commit messages) are listed in the audit report, not here.

## D34 · Security pass 3 polish · accepted 2026-12-09

Status: accepted
Scope: `packages/server/`, `docs/`, `README.md`, `CONTRIBUTING.md`, `test/`
Reason: The third red/blue pass verified every earlier fix (safeUrl against a 615-case browser-oracle battery, the bearer throttle live, headers, workflows, `_headers`, ignore files) and found no new exploitable issue; it left documentation and test polish.
References: D32, D33

- **Client responses carry a `Content-Security-Policy` header** mirroring the client page's `<meta>` policy plus `frame-ancestors 'none'`, which a meta tag cannot set; API responses stay header-free JSON.
- **The credential throttle is documented** where sign-in is documented (`packages/server/README.md`, `docs/run-an-app.md`): same delay for every wrong credential, 429 past 10 wrong sign-ins or 100 wrong bearer tokens per address in 10 minutes, the right token always works.
- **The bearer throttle has a test** (101 concurrent wrong bearers: exactly one 429, then the right token gets 200), and the framing/CSP headers are asserted in tests.
- **`SECURITY.md` is linked from `README.md` and `CONTRIBUTING.md`.**

Owner-side items remain as listed in the audit report: enable secret scanning, push protection and private vulnerability reporting on GitHub, branch protection with code-owner review on `main`, required reviewers on the `npm-release` environment, Dependabot security updates, the private-name collision that currently blocks `check:public`/`release-preflight`, and a history purge (removed editor code, old `docs/superpowers` blobs, `Claude-Session` trailers) which needs explicit coordination before any public history rewrite.
