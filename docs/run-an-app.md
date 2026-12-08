# Run an app

This guide runs a project that keeps records. It starts the Weave server on the bookings template, signs in and adds a booking. The server stores the records in a SQLite file and serves the project in the browser.

## 1. Prepare a copy of the project

From the Weave repository, with Node 26, run `npm ci` and then `npm run build:packages`.

Copy the `templates/bookings` folder into a working folder. Its project declares a booking with a client, a date and a status, a list block and an entry block.

## 2. Start the server

`@chouket/weave-server` is published from version 0.5.0. Install it in the working folder:

```sh
npm install @chouket/weave-server
```

Before that release, skip the install and run the built server of your repository checkout. Run it from the repository root and give the path of the copied project, for example:

```sh
WEAVE_TOKEN="a secret of at least 32 characters" node packages/server/dist/cli.js --project /path/to/working-folder/weave.json
```

Choose a secret of at least 32 characters and give it to the server in `WEAVE_TOKEN`. The server never reads it from the command line.

```sh
WEAVE_TOKEN="a secret of at least 32 characters" npx @chouket/weave-server --project weave.json
```

The server prints its address, `http://127.0.0.1:4310` by default, and refuses to start without a valid token. The records go to `weave-data.sqlite` next to the project unless you pass `--data <file>`. Use `--port <n>` to change the port.

## 3. Sign in

Open the address in a browser and enter the token. The client keeps a session cookie, so you sign in once. **Sign out** ends the session. Otherwise it ends after 12 hours without a request, 7 days after sign-in even when you keep using it, or when the server restarts, since sessions live in memory. Closing the browser does not sign you out: the cookie lasts 7 days. A script can skip the session and send `Authorization: Bearer <token>` instead.

Browsers share cookies between the ports of one host, so two servers on the same host share the session cookie: signing in to one signs you out of the other.

The page shows the list of bookings and the form to add one. A new booking appears in the list. Stop the server with `Ctrl+C` and start it again: the records are still there.

The server runs no project code, so form blocks (their flows and actions) do not run there: submitting a form ends on its failure feedback. List and entry blocks work, since the server stores their records.

## 4. Choose the address

The server listens on `127.0.0.1`, so only the machine itself reaches it. To serve other machines, pass an address of the machine with `--host`, for example an address of a private network:

```sh
WEAVE_TOKEN="a secret of at least 32 characters" npx @chouket/weave-server --project weave.json --host 10.0.0.12
```

The server does not speak HTTPS. Before exposing it beyond a network you trust, put an HTTPS edge (a reverse proxy) in front of it. That edge is the host's job. When it sends `X-Forwarded-Proto: https`, the server marks the session cookie `Secure`.

## Change the model

The server checks model changes saved through its API (`PUT /api/project`). Renaming a label is free, and deleting a field hides its values without erasing them. While an object has records, the server refuses to delete it or to change the type of one of its fields, also when a deleted field comes back under the same key with another type: the record store remembers the type of every field key.

Editing `weave.json` by hand bypasses these checks; the server reads the file again on every request. The records of a removed object are kept but no page reaches them, and a retyped field shows its stored values as they were. The store keeps the type it remembered, so saves through the API that keep the new type are refused until the field has its former type again.

## Use your own storage

The server is one way to keep records. A React page can instead pass its own `records` adapter to `Page`; see [Build with Weave UI](weave-ui.md). From Node, `startServer` from `@chouket/weave-server` starts the same server in your process. The properties of the project are listed in the [API reference](api-reference.md#structure-of-weavejson).
