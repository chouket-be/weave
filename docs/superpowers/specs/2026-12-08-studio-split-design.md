# Move Studio to a private repository and remove Site

Status: approved 2026-12-08. Size: small change.

## Intent

Studio is about to be redesigned into a commercial, subscription-based builder
for data applications (data, screens, circuits, connectors). That redesign must
happen in private. Site, the local page publishing surface, is no longer wanted
in Weave. This change prepares both moves before any redesign work starts.

## Boundary between public and private

- Public (this repository): tokens, Weave UI, brand, the runtime engine and the
  project format, documentation, example templates. An application created with
  Studio must stay runnable without a subscription.
- Private (`chouket-be/weave-studio`): the Studio editor, the hosted data store
  and premium connectors.

## Approaches

- Chosen: move Studio to a new private repository that consumes the published
  npm packages; delete Site outright.
- Considered: keep Studio in the public repository under its noncommercial
  license. Rejected: the redesign is the commercial product.
- Considered: move Site with Studio. Rejected: Site is not wanted any more.

## Changes

New private repository `chouket-be/weave-studio`:

- Copy `apps/studio`, its Vite and Electron build and its verification journeys.
- Depend on the published `@chouket/weave-ui`, `@chouket/weave` and
  `@chouket/weave-tokens` instead of workspaces.
- Start without git history (git-filter-repo is not installed); the first
  commit names the last public commit that contained Studio.

Public repository:

- Remove `apps/studio`, `apps/site`, `templates/site-vitrine`, the `studio` and
  `site` scripts, `main` and the `electron` dependency in `package.json`, the
  Studio or Site `scripts/verify*.mjs` journeys, their screenshots and the
  documentation passages that describe them.
- Keep `templates/contact-page` and `templates/callback-request` as examples of
  the public project format.
- Keep the workspace stylesheet in Weave UI for now: Studio still uses it. Its
  future is decided during the redesign.
- Add a decision to `DECISIONS.md` (Studio private, Site removed, the boundary
  above) and update `ROADMAP.md`, `README.md` and `AGENTS.md`.

## Known gap

Site is the only component that runs a published page and delivers its form
submission. After its removal nothing executes a created application until the
runtime gains that capability during the redesign. Studio previews keep working
because they simulate outcomes.

## Verification

`npm run check`, `npm run build:docs` and `npm run check:public` pass on the
public repository. Studio starts from the new repository.

## Out of scope

The Studio redesign, the runtime data model, generic circuits, the connector
interface and the hosted data store.
