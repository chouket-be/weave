# Data model and Weave server: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `weave.json` can describe object types, a page can list and create their records, and a public Weave server stores those records in SQLite, serves the project and runs the app behind a token sign-in.

**Architecture:** The engine (`@chouket/weave`) gains format version 4 with a `data` model, list and entry blocks, record validation and model-change rules, all pure functions. Weave UI's `Page` renders list and entry blocks through a `records` adapter, with a new `DataTable` component. A new package, `@chouket/weave-server`, depends on both: a Node HTTP server (project API, record API, session sign-in, static client) with a SQLite store (`node:sqlite`), a `weave-server` command, and a prebuilt browser client that renders the project.

**Tech Stack:** Node 26 (`node:http`, `node:sqlite`, `node:crypto`), TypeScript, React 19, Vite 8, `node:test`, Playwright 1.65.

**Spec:** the approved Studio redesign design lives in the private Studio repository; this plan implements its public part for slice 1. The parts that bind this plan are restated in Global Constraints and in the task interfaces.

## Global Constraints

- English everywhere. Never name a product or a client that uses Weave.
- Weave UI renders no fixed visible text: every new label is a `PageLabels` key with an English default (`test/ui-literals.test.mjs`).
- No new third-party dependency: SQLite is `node:sqlite`, HTTP is `node:http`. Record that in the new decision.
- Format: versions 1 to 3 keep opening and are normalized to version 4 with `data: {}`.
- Field identifiers are stable keys distinct from labels, matching `/^[a-z][a-zA-Z0-9_]*$/`. Field types: `text`, `number`, `date` (`YYYY-MM-DD`), `choice` (one of `options`).
- Model changes while records exist: renaming labels is free; deleting a field hides its values without erasing them; deleting an object type that has records, or changing a field's type while its object has records, is refused.
- Server: listens on `127.0.0.1` unless told otherwise; requires a token of at least 32 characters (`WEAVE_TOKEN`); compares tokens in constant time; the API accepts `Authorization: Bearer <token>` or a session cookie; the session cookie is `HttpOnly`, `SameSite=Strict`, `Path=/`, and `Secure` when the request arrived over HTTPS (`X-Forwarded-Proto: https`); request bodies are JSON only, at most 1 MiB. The server never runs project TypeScript.
- One project per server process. Preview and the running app share one store.
- The new package joins the fixed version group; the release is a minor version (format 4).

## Review Focus

1. A version 3 project with forms and compositions saved through `PUT /api/project` → it comes back as version 4 and still renders and previews exactly as before. Pinned in Task 1 (`a v3 project normalizes to v4 unchanged`) and Task 4 (`a saved v3 project round-trips`).
2. A request with a wrong, short or missing token, or a forged cookie → 401 and no data, on every API route, including the static client's `/api/*` calls. Pinned in Task 4 (`every API route refuses without credentials`).
3. A record posted with an unknown field, a wrong type, a missing required field or a choice outside its options → 400 naming the field, and nothing stored. Pinned in Task 2 and Task 4.
4. A model change that drops an object type with records or retypes a field with records → 409 naming the object and the field, and the project file is unchanged on disk. Pinned in Task 4 (`a refused model change leaves the file untouched`).
5. A body over 1 MiB or with another content type → 413 or 415, without buffering the whole body. Pinned in Task 4.

---

### Task 1: Format version 4 with a data model, list and entry blocks

**Files:**
- Modify: `packages/runtime/project.ts`
- Create: `templates/bookings/weave.json`
- Test: `test/data-model.test.mjs`

**Interfaces:**
- Produces (exported from `@chouket/weave`):
  - `type FieldType = "text" | "number" | "date" | "choice"`
  - `type DataField = { label: string; type: FieldType; required?: boolean; options?: string[] }` (`options` only and always for `choice`, non-empty, unique)
  - `type DataObject = { label: string; fields: Record<string, DataField> }`
  - `Project` becomes `version: 4` with `data: Record<string, DataObject>`
  - `Block` gains `{ id; component; type: "list"; title; object: string; columns: string[] }` and `{ id; component; type: "entry"; title; button; object: string; fields: string[]; confirmation: string }`
  - `Component.type` gains `"list"` (editable among `title`) and `"entry"` (editable among `title`, `button`)
  - `validate(value)` accepts versions 1 to 4 and returns version 4

- [ ] **Step 1: Write the failing tests** in `test/data-model.test.mjs`:
  - `a v3 project normalizes to v4 unchanged`: `validate(contact-page)` has `version: 4`, `data: {}`, and the same `blocks`, `flows`, `groups` as before (deepEqual).
  - `the bookings template validates`: `validate(templates/bookings/weave.json)` returns `data.booking.fields` with keys `client`, `date`, `status`; `status.options` is `["Pending", "Confirmed", "Cancelled"]`.
  - `invalid data models are refused`: field key `Client` → throws `/booking.*Client/`; type `"money"` → throws `/booking.*client/`; `choice` without options → throws; list `columns` naming a missing field → throws `/Bookings list/`; entry `object` naming a missing type → throws `/New booking/`.
- [ ] **Step 2:** Run `node --test test/data-model.test.mjs`. Expected: FAIL (version 4 unknown, template missing).
- [ ] **Step 3: Implement in `project.ts`.** Version 3 input becomes `{ ...input, version: 4, data: {} }`; versions 1 and 2 go through their existing paths, then the same step. Validate `data` (keys, labels, types, options) before blocks; `validateBlock` checks list and entry blocks against `project.data` and their component type; errors name the object and field, or the block title. `validatePublication` ignores list and entry blocks. Write `templates/bookings/weave.json`: name `Bookings`, object `booking` (label `Booking`; `client` text required, `date` date required, `status` choice with the three options), components `bookingList` (list) and `bookingEntry` (entry), blocks `Bookings list` (columns `client`, `date`, `status`) then `New booking` (fields `client`, `date`, `status`, button `Add booking`, confirmation `Booking added.`), `actions: []`, `flows: {}`, `groups: {}`.
- [ ] **Step 4:** Run `node --test test/data-model.test.mjs test/project.test.mjs`. Expected: PASS (existing project tests that assert `version: 3` are updated to 4 in this step, nothing else).
- [ ] **Step 5:** Commit `Add a data model to the project format (version 4)`.

### Task 2: Record validation and model-change rules

**Files:**
- Create: `packages/runtime/data.ts`
- Modify: `packages/runtime/index.ts` (export it)
- Test: `test/data-model.test.mjs`

**Interfaces:**
- Consumes: `Project`, `DataObject` from Task 1.
- Produces:
  - `validateRecord(object: DataObject, values: unknown): Record<string, string | number>` — returns the cleaned values; throws `Error("<field label>: <reason>")` for an unknown field key, a wrong type, a missing required field, a `date` that is not a real `YYYY-MM-DD` day, a choice outside `options`. Empty strings count as missing.
  - `modelChangeIssue(previous: Project, next: Project, counts: Record<string, number>): string | null` — `counts[type]` is the number of stored records; returns `"<object label> has records: it cannot be removed."` or `"<object label> · <field label> has records: its type cannot change."`, else `null`.

- [ ] **Step 1: Write the failing tests**: `records are validated against their object` (one case per rule above, plus a valid booking returning `{ client: "A. Martin", date: "2026-12-12", status: "Pending" }`, and `"2026-02-30"` refused); `model changes keep stored records safe` (removing `booking` with `counts.booking = 2` → message; with `0` → `null`; retyping `date` to `text` with records → message; deleting field `status` with records → `null`; relabelling → `null`).
- [ ] **Step 2:** Run them. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `data.ts` with the two signatures.
- [ ] **Step 4:** Run `node --test test/data-model.test.mjs`. Expected: PASS.
- [ ] **Step 5:** Commit `Validate records and model changes`.

### Task 3: DataTable and the list and entry blocks in Page

**Files:**
- Modify: `packages/ui/static.tsx` (add `DataTable`), `packages/ui/components.css` (its styles, semantic `--ck-*` only), `packages/ui/Page.tsx`
- Modify: the component guide sources under `apps/docs/components/` that list components and their usage (`ui-component-usage.json` and the guide page that renders it), `docs/weave-ui.md` (Render a project in React: the `records` prop)
- Test: `test/ui-literals.test.mjs` (must stay green), `test/browser/` new spec `data-blocks.spec.mjs`

**Interfaces:**
- Consumes: Task 1 block types, Task 2 nothing at runtime (the server validates).
- Produces:
  - `DataTable({ caption, columns, rows, empty }: { caption: string; columns: { key: string; label: string }[]; rows: { id: string; cells: Record<string, ReactNode> }[]; empty: ReactNode })` — a semantic `<table>` with `<caption>`, header cells with `scope="col"`, horizontal scroll inside its own container on narrow screens, `empty` shown in place of the body when there are no rows.
  - `Page` prop `records?: RecordsAdapter` where `type RecordsAdapter = { list(object: string): Promise<{ id: string; values: Record<string, string | number> }[]>; create(object: string, values: Record<string, string>): Promise<void> }`; exported type.
  - `PageLabels` new keys with English defaults: `loading: "Loading…"`, `noRecords: "Nothing here yet."`, `recordsUnavailable: "These records are not available."`, `chooseOption: "Choose…"`.
  - A list block renders `DataTable` with the block title as caption and the object's field labels as columns; it reloads after an entry block on the same page creates a record. An entry block renders a form: `text` → `Input`, `number` → `Input type="number"`, `date` → `Input type="date"`, `choice` → `Select` with `chooseOption` first; required fields carry `required`; on success it shows `confirmation` in a success `Notice` and resets; on failure it shows the server's message in a danger `Notice` and keeps the input. Without `records`, list blocks show `recordsUnavailable` and entry submit buttons are disabled.

- [ ] **Step 1: Write the failing browser test** `data-blocks.spec.mjs` against a fixture page in the component guide (add a `Data blocks` example rendering `Page` with the bookings template and an in-memory adapter): adding a booking through the form makes it appear in the table; an adapter that rejects shows the error and keeps the values; Axe passes in light and dark; the table caption is `Bookings list`.
- [ ] **Step 2:** Run `npm run build:docs && npx playwright test test/browser/data-blocks.spec.mjs`. Expected: FAIL.
- [ ] **Step 3:** Implement `DataTable`, the two blocks in `Page`, the guide example and usage entry, and the guide section.
- [ ] **Step 4:** Run `npm run check && npm run build:docs && npm run test:browser`. Expected: PASS.
- [ ] **Step 5:** Commit `Render list and entry blocks with DataTable`.

### Task 4: The Weave server package: store, API and sign-in

**Files:**
- Create: `packages/server/package.json` (`@chouket/weave-server`, version equal to the group, `type: module`, `engines.node >=26`, dependencies `@chouket/weave` and `@chouket/weave-ui` at the exact group version, `bin: { "weave-server": "./dist/cli.js" }`, exports `.` → `dist/index.js`), `README.md`, `LICENSE`, `NOTICE`, `CHANGELOG.md`, `tsconfig.build.json`
- Create: `packages/server/store.mjs`, `packages/server/server.mjs`, `packages/server/cli.mjs`, `packages/server/index.mjs`
- Modify: `scripts/build-package.mjs` (entry `server`), `scripts/workspace-sources.mjs`, `tsconfig.json` paths, `scripts/pack-check.mjs` workspaces, `test/package-metadata.test.mjs` and `test/unpublished.test.mjs` package lists, `.changeset/config.json` fixed group
- Test: `test/server.test.mjs`

**Interfaces:**
- Consumes: `validate`, `validateRecord`, `modelChangeIssue` (Tasks 1–2); `readProject`, `saveProject` from `@chouket/weave/node`.
- Produces:
  - `openStore(file: string): { list(object: string): { id: string; values: object; created: string }[]; create(object: string, values: object): { id: string; values: object; created: string }; counts(): Record<string, number>; close(): void }` — one table `records(id TEXT PRIMARY KEY, object TEXT NOT NULL, "values" TEXT NOT NULL, created TEXT NOT NULL)`, ids from `crypto.randomUUID()`, `list` ordered by `created` then `id`, values stored as JSON.
  - `startServer({ projectFile, dataFile, token, host = "127.0.0.1", port = 0, clientDir }): Promise<{ url: string; close(): Promise<void> }>` — throws before listening if `token` is shorter than 32 characters.
  - Routes (JSON in and out; errors as `{ error: string }`):
    - `POST /api/session` `{ token }` → 204 + session cookie `weave_session` (random 32 bytes, base64url, kept in memory); wrong token → 401. `DELETE /api/session` → 204, cookie cleared.
    - `GET /api/project` → the validated project. `PUT /api/project` → validates, checks `modelChangeIssue` against `store.counts()` (409 with the message), saves with `saveProject`, returns the saved project.
    - `GET /api/records/:object` → list; unknown object → 404. `POST /api/records/:object` → `validateRecord` (400 with its message) then create → 201 with the record.
    - Anything else under `/api/` → 404. Other `GET` paths → files from `clientDir`, `index.html` for unknown paths; no directory traversal outside `clientDir`.
  - `weave-server --project <weave.json> [--data <file>] [--host <address>] [--port <n>]`: token from `WEAVE_TOKEN`; data file defaults to `weave-data.sqlite` next to the project; prints `Weave server: <url>`.

- [ ] **Step 1: Write the failing tests** in `test/server.test.mjs`, each on a temp copy of `templates/bookings` with a 40-character token:
  - `every API route refuses without credentials` (no header, wrong bearer, short token, forged cookie → 401 on all five API routes);
  - `a token signs in and the session reaches the API` (cookie attributes `HttpOnly`, `SameSite=Strict`, `Path=/`; `Secure` only with `X-Forwarded-Proto: https`);
  - `records are stored, listed and survive a restart`;
  - `invalid records are refused and nothing is stored` (400 naming the field, list still empty);
  - `a refused model change leaves the file untouched` (409; file bytes identical);
  - `a saved v3 project round-trips` (PUT contact-page v3 → GET returns v4 with the same blocks);
  - `oversized or non-JSON bodies are refused` (413 for 1 MiB + 1 byte, 415 for `text/plain`);
  - `the server refuses a short token before listening`;
  - `static files stay inside the client folder` (`/../package.json` and `/%2e%2e/package.json` → `index.html` or 404, never the file).
- [ ] **Step 2:** Run `node --test test/server.test.mjs`. Expected: FAIL.
- [ ] **Step 3:** Implement the store, server, CLI and package wiring.
- [ ] **Step 4:** Run `npm run check`. Expected: PASS, including package metadata and boundaries for the new package.
- [ ] **Step 5:** Commit `Add the Weave server with its record store and sign-in`.

### Task 5: The browser client served by the server

**Files:**
- Create: `packages/server/client/index.html`, `packages/server/client/main.tsx`
- Modify: `scripts/build-package.mjs` (build `client/` with Vite into `dist/client`), `packages/server/server.mjs` (default `clientDir` = the package's `dist/client`)
- Create: `scripts/verify-server.mjs`
- Modify: `.github/workflows/check.yml` (run `node scripts/verify-server.mjs` after `test:browser` on every OS)

**Interfaces:**
- Consumes: `startServer` (Task 4), `Page` with `records` (Task 3).
- Produces: a client that calls `GET /api/project`; on 401 shows a sign-in form (one password field for the token, submit `Sign in`), posts `/api/session`, then renders `Page` with a `RecordsAdapter` over `/api/records/:object`. Its visible labels are an English `labels` object in `main.tsx`. The page sets the same CSP as Studio's (`default-src 'self'`).

- [ ] **Step 1: Write the failing journey** `scripts/verify-server.mjs` (Playwright Chromium, headless): start `startServer` on a temp copy of the bookings template; open the URL; sign in with the token; add `A. Martin`, `2026-12-12`, `Pending`; see the row; stop and restart the server on the same files; reload; the row is still there; a wrong token shows the error and no data; screenshot to `artifacts/server-app.png`.
- [ ] **Step 2:** Run `npm run build:packages && node scripts/verify-server.mjs`. Expected: FAIL.
- [ ] **Step 3:** Implement the client and its build.
- [ ] **Step 4:** Run `npm run check && node scripts/verify-server.mjs`. Expected: PASS.
- [ ] **Step 5:** Commit `Serve the running app from the Weave server`.

### Task 6: Decision, documentation and release note

**Files:**
- Modify: `DECISIONS.md` (`D30 · Data model and Weave server · accepted <date>`: format 4, the field and model-change rules, the server's security rules from Global Constraints, `node:sqlite` with no new dependency, the new package and why it is separate: it depends on both the engine and Weave UI), `docs/api-reference.md` (structure of `weave.json`: `data`, list and entry blocks), a new guide `docs/run-an-app.md` registered in `apps/docs/content.ts` under `Start` (start the server on the bookings template with `WEAVE_TOKEN`, sign in, bind an address such as a private network address, the HTTPS edge is the host's job), `README.md` (package list and Get started), `RELEASING.md` (the new package and its name reservation), `.changeset/data-and-server.md` (minor, all five packages)
- Test: `npm run check`, `npm run build:docs`, `npm run test:browser`, `npm run check:public`

- [ ] **Step 1:** Write the documents.
- [ ] **Step 2:** Run the four commands. Expected: PASS; `check:public` reports no private reference.
- [ ] **Step 3:** Commit `Document the data model and the Weave server`.

**Owner step after merge, not part of this plan:** reserve `@chouket/weave-server` on npm with `node scripts/reserve-names.mjs` and link its trusted publisher (RELEASING.md), then merge the "Version packages" pull request to publish 0.5.0. Studio's plan starts from that release.
