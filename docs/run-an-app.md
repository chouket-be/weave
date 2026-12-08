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

Before that release, skip the install and run the built server of a repository checkout with `node packages/server/dist/cli.js` in place of the `npx` command below.

Choose a secret of at least 32 characters and give it to the server in `WEAVE_TOKEN`. The server never reads it from the command line.

```sh
WEAVE_TOKEN="a secret of at least 32 characters" npx @chouket/weave-server --project weave.json
```

The server prints its address, `http://127.0.0.1:4310` by default, and refuses to start without a valid token. The records go to `weave-data.sqlite` next to the project unless you pass `--data <file>`. Use `--port <n>` to change the port.

## 3. Sign in

Open the address in a browser and enter the token. The client keeps a session cookie, so you sign in once. The session ends when you close the browser or when the server restarts, since sessions live in memory. A script can skip the session and send `Authorization: Bearer <token>` instead.

The page shows the list of bookings and the form to add one. A new booking appears in the list. Stop the server with `Ctrl+C` and start it again: the records are still there.

## 4. Choose the address

The server listens on `127.0.0.1`, so only the machine itself reaches it. To serve other machines, pass an address of the machine with `--host`, for example an address of a private network:

```sh
WEAVE_TOKEN="a secret of at least 32 characters" npx @chouket/weave-server --project weave.json --host 10.0.0.12
```

The server does not speak HTTPS. Before exposing it beyond a network you trust, put an HTTPS edge (a reverse proxy) in front of it. That edge is the host's job. When it sends `X-Forwarded-Proto: https`, the server marks the session cookie `Secure`.

## Change the model

Edit `data` in `weave.json` and restart. Renaming a label is free, and deleting a field hides its values without erasing them. The server refuses to delete an object that has records, or to change the type of one of its fields.

## Use your own storage

The server is one way to keep records. A React page can instead pass its own `records` adapter to `Page`; see [Build with Weave UI](weave-ui.md). From Node, `startServer` from `@chouket/weave-server` starts the same server in your process. The properties of the project are listed in the [API reference](api-reference.md#structure-of-weavejson).
