# Move Studio to a private repository and remove Site: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Studio lives and starts in a new private repository on the published packages; the public repository no longer contains Studio or Site and all its checks pass.

**Architecture:** Two repositories. The private `chouket-be/weave-studio` holds the Electron editor and depends on `@chouket/weave`, `@chouket/weave-ui`, `@chouket/weave-tokens` and `@chouket/weave-brand` at 0.4.1 from npm. The public `chouket-be/weave` keeps tokens, UI (including the `./studio` workspace export), brand, runtime, docs and two example templates.

**Tech Stack:** Node 26, npm, Vite 8, Electron 45, React 19, Playwright 1.65.

**Spec:** `docs/superpowers/specs/2026-12-08-studio-split-design.md`

## Global Constraints

- Everything in English. Never name a product or a client that uses Weave.
- Pin dependencies at the versions already in the public `package.json` (Electron 45.6.1, Vite 8.4.1, React 19.3.1, Playwright 1.65.2, TypeScript 7.0.2); Weave packages at `0.4.1` (checked with `npm view` on 2026-12-08).
- The private repository starts without history; its first commit message names public commit `85b9982` as the source.
- Public repository: `npm run check`, `npm run build:docs`, `npm run check:public` pass before push.
- Creating the GitHub repository is outward-facing: it is created **private** with `gh repo create chouket-be/weave-studio --private`.

## Review Focus

1. A Studio file still imports `../../packages/...` or `../../templates/...` in the private repo → `npm run typecheck` there must fail on it; Task 1 greps for it.
2. Studio's Site mode (`location.pathname === "/edit"`, `SitePages`) left half-removed → the editor must still render Interface, Interactions and Preview; Task 1's journey covers it.
3. A public guide still links to a removed guide or screenshot → `test/docs-links.test.mjs` must pass; Task 3.
4. `npm run check` still calls the removed root `build` script → Task 2 rewrites `check`.
5. CI still runs the removed journeys → Task 2 edits `.github/workflows/check.yml`.

---

### Task 1: Create the private Studio repository

**Files (in a new folder `~/Projects/chouket/weave-studio`):**
- Create: `package.json`, `vite.config.mjs`, `tsconfig.json`, `index.html`, `README.md`, `LICENSE` (copy of `apps/studio/LICENSE`), `.gitignore`
- Copy into `src/`: `app.tsx`, `BlockComposition.tsx`, `BlockDrag.tsx`, `Blueprint.tsx`, `InteractionCanvas.tsx`, `style.css`, `window.d.ts`, `main.mjs`, `preload.cjs`
- Copy: `templates/contact-page/weave.json` → `src/starter.json`
- Copy and adapt: `scripts/verify.mjs`, `scripts/verify-composition.mjs`, `scripts/close-verifier-studio.mjs` → `scripts/`
- Do not copy: `SitePages.tsx`, `scripts/verify-callback.mjs` (Site delivery only)

**Interfaces:**
- Produces: `npm run studio` (build then `electron .`), `npm run typecheck` (`tsc --noEmit`), `npm run verify` (runs both journeys).

- [ ] **Step 1:** `package.json`: `"private": true`, `"type": "module"`, `"main": "src/main.mjs"`, dependencies `@chouket/weave`, `@chouket/weave-ui`, `@chouket/weave-tokens`, `@chouket/weave-brand` at `0.4.1`, `react`/`react-dom` `19.3.1`; devDependencies `electron`, `vite`, `typescript`, `@types/react`, `@types/react-dom`, `playwright` at the public repo's versions. Scripts: `build` (`vite build --base=./`), `studio`, `typecheck`, `verify`.
- [ ] **Step 2:** Replace workspace imports: `../../packages/runtime/{project,interaction,composition}` → `@chouket/weave`; `../../packages/runtime/{files,extensions}.mjs` → `@chouket/weave/node`; the starter import → `./starter.json`; the icon PNG in `main.mjs` → resolve `@chouket/weave-brand/weave/weave-studio-icon.png` with `import.meta.resolve`.
- [ ] **Step 3:** Remove Site mode from `app.tsx`: the `site` constant becomes absent, every `site ? a : b` keeps `b`, `publicPage` and the `SitePages` block go, the view list is always `["Interface", "Interactions", "Preview"]`.
- [ ] **Step 4:** Adapt `verify.mjs` and `verify-composition.mjs`: delete every step that starts or drives Site (`npm run site`, `/edit`, published-page checks); keep the Electron steps and screenshots to `artifacts/`.
- [ ] **Step 5: Verify**
  Run: `npm install && grep -rn "\.\./\.\./" src scripts; npm run typecheck && npm run build && xvfb-run -a npm run verify`
  Expected: grep prints nothing; typecheck, build and both journeys pass.
- [ ] **Step 6:** `README.md` (what Studio is, `npm install`, `npm run studio`, Linux sandbox note, source = public commit `85b9982`). `git init`, commit, `gh repo create chouket-be/weave-studio --private --source . --push`.

### Task 2: Remove Studio and Site from the public repository

**Files:**
- Delete: `apps/studio/`, `apps/site/`, `templates/site-vitrine/`, `index.html`, `vite.config.mjs`, `.env.example`, `scripts/verify.mjs`, `scripts/verify-callback.mjs`, `scripts/verify-composition.mjs`, `scripts/close-verifier-studio.mjs`, the 21 Studio/Site/callback/composition screenshots in `docs/screenshots/` and `artifacts/` (list: `ls docs/screenshots | grep -E "studio|site|callback|composition"`)
- Modify: `package.json` (drop `main`, scripts `dev`, `build`, `studio`, `site`, devDependency `electron`; `check` loses `&& npm run build`), `package-lock.json` (`npm install`), `tsconfig.json` (unchanged: `apps/docs` still needs `apps/**/*.tsx`), `test/english-only.test.mjs` (roots `["packages", "scripts"]`, test name without Studio and Site), `scripts/workspace-sources.mjs:2` comment, `.github/workflows/check.yml` (drop the six journey steps and the Playwright/xvfb setup they alone need), licensing: PolyForm covered only `apps/studio/`, so root `package.json` `license` becomes `"Apache-2.0"` and the PolyForm mentions go from `NOTICE`, `TRADEMARKS.md`, `packages/brand/NOTICE`, `packages/brand/TRADEMARKS.md`, `packages/runtime/NOTICE` and `README.md` (license section).

- [ ] **Step 1:** Delete and modify as listed.
- [ ] **Step 2: Verify**
  Run: `npm install && npm run check`
  Expected: PASS, and `git grep -n "apps/studio\|apps/site\|npm run studio\|npm run site"` lists only docs handled in Task 3.
- [ ] **Step 3:** Commit `Remove Studio and Site from the public repository`.

### Task 3: Update the documentation

**Files:**
- Delete: `docs/contact-page-tutorial.md`, `docs/first-code-project.md` (both are Studio + Site walkthroughs); their entries in `apps/docs/content.ts` and any import of them.
- Modify: `docs/create-a-weave-component.md` (keep the field and action contracts and the `weave.json` declaration; remove the Studio and Site run steps and their troubleshooting rows; testing becomes the engine's validation with `@chouket/weave/node`), `docs/weave-ui.md` (remove "Try a journey", the Site rows and the Site paragraph; keep the brand table and the `./studio` export description as "the editor workspace"), `docs/api-reference.md` (Studio wording on `name` → "Name shown in editors"), `docs/index.md` and `apps/docs/Documentation.tsx:191` if they point to removed guides, `apps/docs/content.ts` descriptions.

- [ ] **Step 1:** Edit as listed.
- [ ] **Step 2: Verify**
  Run: `npm run check && npm run build:docs && npm run test:browser`
  Expected: PASS, including `test/docs-links.test.mjs`.
- [ ] **Step 3:** Commit `Update the documentation without Studio and Site`.

### Task 4: Record the decision and update the project files

**Files:**
- Modify: `DECISIONS.md` (new decision `D<next> · Studio leaves the public repository; Site is removed · accepted 2026-12-08`, with the public/private boundary from the spec and the known gap; mark the Site and Electron lines of earlier decisions as superseded by it), `ROADMAP.md` (rows "Site delivery", "Visual connections", "Reusable blocks", "Studio workspace" note the move or removal; drop Site items from "Continuing"; add the redesign as next milestone without product names), `README.md` (intro list without Studio and Site, remove the Studio, Site demonstration, callback and reusable-blocks sections, Get started points to the templates and the engine, verification paragraph without journeys), `AGENTS.md:6` (drop the journeys clause), `CONTRIBUTING.md:13` (drop the line).

- [ ] **Step 1:** Edit as listed.
- [ ] **Step 2: Verify**
  Run: `npm run check && npm run build:docs && npm run check:public`
  Expected: PASS and "No private reference".
- [ ] **Step 3:** Commit `Record the Studio move and the Site removal`, push the branch, open the pull request.
