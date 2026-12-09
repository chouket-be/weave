# @chouket/weave-server

## 0.7.0

### Patch Changes

- Updated dependencies []:
  - @chouket/weave@0.7.0

## 0.6.0

### Patch Changes

- Updated dependencies [[`d2d69be`](https://github.com/chouket-be/weave/commit/d2d69bee0043a1714569252e650b7ef659a6b917)]:
  - @chouket/weave@0.6.0

## 0.5.1

### Patch Changes

- [#72](https://github.com/chouket-be/weave/pull/72) [`7c2f3f6`](https://github.com/chouket-be/weave/commit/7c2f3f68a4b17c24a3104fccb74491a6d6c7af26) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Sessions now expire. A session ends after 12 hours without an authenticated request, or 7 days after sign-in even when it stays in use; an expired session answers 401 like any unknown one. The session cookie carries `Max-Age=604800`, so it now survives closing the browser until one of these limits ends it. Requests with `Authorization: Bearer <token>` are unchanged and never open or extend a session.
- Updated dependencies []:
  - @chouket/weave@0.5.1

## 0.5.0

### Minor Changes

- [#61](https://github.com/chouket-be/weave/pull/61) [`5f6a01c`](https://github.com/chouket-be/weave/commit/5f6a01c515ff68a4448cb36ed7235978fb8432f1) Thanks [@UnPtitBelge](https://github.com/UnPtitBelge)! - Project format 4 adds a data model (`data`) and the `list` and `entry` blocks; earlier versions keep opening. Weave UI adds `DataTable` and a `records` property on `Page`. The new `@chouket/weave-server` package runs one project with its records in SQLite, behind a token, and serves a browser client.

### Patch Changes

- Updated dependencies [[`5f6a01c`](https://github.com/chouket-be/weave/commit/5f6a01c515ff68a4448cb36ed7235978fb8432f1), [`e406d9a`](https://github.com/chouket-be/weave/commit/e406d9aa56b22c743d77921cc9e6b1d52cb11436), [`dcd3c28`](https://github.com/chouket-be/weave/commit/dcd3c28fba6f27c51cceebf148a0c149541623fe)]:
  - @chouket/weave@0.5.0
