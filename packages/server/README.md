# @chouket/weave-server

> **Alpha.** Weave 0.x may change between minor versions. Pin the exact version.

The Weave server runs one `weave.json` project: it serves the project and its records over a small JSON API, keeps the records in a SQLite file (`node:sqlite`, no extra dependency) and signs in with a token. It also serves a browser client, built from Weave UI, that renders the project and its records. Node 26 or later.

## Run

```sh
npm install @chouket/weave-server
WEAVE_TOKEN="a secret of at least 32 characters" npx @chouket/weave-server --project weave.json
```

| Option | Default |
| --- | --- |
| `--project <weave.json>` | Required. |
| `--data <file>` | `weave-data.sqlite` next to the project. |
| `--host <address>` | `127.0.0.1`. |
| `--port <n>` | `4310`. |

Set `WEAVE_TOKEN` (at least 32 characters); the server refuses to start without it. Set `WEAVE_TRUST_PROXY=1` when an HTTPS edge in front of the server overwrites `X-Forwarded-Proto`: the session cookie is then marked `Secure` for the requests the edge reports as HTTPS. Without it, the header from any client is ignored. Open the printed address and sign in with the token.

A wrong sign-in or a wrong bearer token always costs the same short delay. Past 10 wrong sign-ins or 100 wrong bearer tokens from one address in 10 minutes, the server answers 429 until the window passes; the right token always works. **Sign out** ends a session. Otherwise a session ends after 12 hours without a request, 7 days after sign-in even when it stays in use, or when the server restarts, since sessions are kept in memory. The session cookie lasts 7 days, so closing the browser does not sign out. A `<meta>` tag in the client page sets a strict policy: `default-src 'self'`, `style-src 'self' 'unsafe-inline'`, `connect-src 'self'`, `object-src 'none'` and `base-uri 'none'`.

The server listens on `127.0.0.1` unless told otherwise. Put an HTTPS edge in front of it before exposing it beyond the machine, and set `WEAVE_TRUST_PROXY=1` so that edge's `X-Forwarded-Proto: https` marks the session cookie `Secure`.

The server runs no project code: list, browse, record, related and entry blocks read and write records, but form blocks (flows and actions) do not run, so a form ends on its failure feedback.

The client's address holds the screen and the record shown, as `?screen=<id>&record=<id>`: it can be bookmarked or shared, a reload lands on the same record, and the browser's back and forward buttons move between screens and records. An address that names no screen of the project opens the first one.

## Routes

After sign-in, the API serves the project and its records:

| Route | Role |
| --- | --- |
| `GET`, `PUT /api/project` | Read the project, or save it after the checks of model changes. |
| `GET /api/records/:object` | The matching records as a JSON array, at most 100 unless `limit` is given (500 at most), with the number of matches before paging in `X-Total-Count`. |
| `POST /api/records/:object` | Create a record. |
| `GET /api/records/:object/counts?field=<key>` | The number of records for each option of a choice field, 0 when there is none. |
| `GET`, `PUT`, `DELETE /api/records/:object/:id` | Read, replace or delete one record. |

The list and the counts take `where.<field>=<value>`, `q=<text>` (the text fields, case-insensitive), `sort=<field>` or `sort=-<field>` (`created` is the creation time); the list also takes `limit` and `offset`. A repeated parameter or an undeclared field is refused with 400, and unknown parameters are ignored. A link to a record that does not exist is refused with 400. Deleting a record that other records link to is refused with 409, naming the object and the number of linking records; nothing is cascaded. The server runs the queries in SQLite and binds every value. The [API reference](https://weave.chouket.be/docs/) lists the statuses and messages.

## Use from Node

```js
import { startServer } from "@chouket/weave-server";

const server = await startServer({ projectFile: "weave.json", token: process.env.WEAVE_TOKEN });
console.log(server.url);
await server.close();
```

Documentation: https://weave.chouket.be/docs/

## License

Apache-2.0 (`LICENSE`, `NOTICE`).
