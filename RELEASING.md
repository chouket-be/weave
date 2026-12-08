# Releasing Weave

Weave publishes five packages on npm: `@chouket/weave-tokens`, `@chouket/weave-brand`, `@chouket/weave`, `@chouket/weave-ui` and `@chouket/weave-server`. They always share one version number. Releases go through [Changesets](https://github.com/changesets/changesets) and the `Release` workflow (`.github/workflows/release.yml`), which publishes with npm trusted publishing: no npm token exists, and every version carries a provenance statement. Weave is in alpha: versions are `0.x`, and a minor version may break the API.

## Before the first release of a new package

`@chouket/weave-server` is at the group version but has never been published. npm links a trusted publisher only to a package that exists (DECISIONS D26), so before the first release that includes it, the maintainer reserves its name and links its publisher:

1. Run `node scripts/reserve-names.mjs`. It prepares a `0.0.0` placeholder for every package of `packages/` in a temporary folder and publishes nothing.
2. Publish the placeholder of `@chouket/weave-server` by hand from its folder (`npm publish`), signed in to npm. The four existing names already exist: leave them.
3. Link its trusted publisher to the `chouket-be/weave` repository and the workflow file `release.yml`, with `npm trust github … --allow-publish`, as for the other packages.
4. Deprecate the placeholder once the first real version is out.

## Add a release note to a pull request

A pull request that changes a published package adds a note:

```sh
npx changeset
```

Choose the bump (`patch` for a fix, `minor` for a feature or a breaking change while Weave is `0.x`) and write one or two sentences for the changelog, from the point of view of someone who installs the packages. Commit the file it creates in `.changeset/`. The `changeset` job of the `Weave checks` workflow fails on a pull request that changes `packages/` without a note. A pull request that touches no package needs none.

## The "Version packages" pull request

Each push to `main` runs the `Release` workflow. While notes are waiting in `.changeset/`, it opens or updates a pull request named **Version packages**. It publishes nothing while notes are waiting, even when a package version is not on npm yet, as for a new package at the group version. That pull request removes the notes, raises the version of the five packages and writes their `CHANGELOG.md`. Nothing is published while it is open.

The workflow opens it with the default GitHub token, so the `Weave checks` workflow does not run on it. The publish job runs every check again before publishing.

### Before merging

On the maintainer's machine, with the branch of the pull request checked out and `npm ci` done:

- [ ] `npm run release:preflight` passed.
- [ ] The latest `Weave checks` run on `main` passed on Linux, macOS and Windows. Pull requests run on Linux only, so this run is the first to try the merged changes on macOS and Windows.

The preflight packs the five archives exactly as npm would publish them, scans them for private references (it reads a term list kept outside the repository) and for secrets (`gitleaks` must be installed), and prints the versions to publish. It is not run in CI because the term list is not in the repository. Merge only when it passed.

### Merging publishes

When the pull request is merged, the workflow sees a version that npm does not have yet. The `publish` job, in the `npm-release` environment:

1. refuses to run outside `chouket-be/weave`;
2. runs `npm run check` and `npm run pack:check`;
3. publishes the five packages one at a time with `node scripts/release-publish.mjs`, dependencies first, waiting until each version is on npm before the next, authenticated by the job's OpenID Connect token;
4. creates the Git tags and the GitHub releases;
5. installs the published packages from the registry into an empty project (`node scripts/verify-registry.mjs`) and fails if it cannot.

The ordered publish has not run against npm yet. If the release action does not read the "New tag:" lines that `changeset tag` prints, the packages are published but the tags and GitHub releases are missing: create them by hand.

The `docs` job then builds the documentation and deploys it to `https://weave.chouket.be/docs/`.

### After publishing

- [ ] The npm page of each package shows the new version and the provenance badge, linked to the workflow run.
- [ ] `https://weave.chouket.be/docs/` shows the new version.
- [ ] In an empty folder, `npm install @chouket/weave-ui` installs its four packages at the new version.

If the publish job failed after some packages were published, fix the cause and re-run the failed job: `release-publish.mjs` skips the versions that are already on npm.

## Deploy only the documentation

To publish a documentation fix between two releases, merge it to `main`, then open **Actions → Release → Run workflow** on `main`. A manual run deploys the documentation and publishes nothing.
