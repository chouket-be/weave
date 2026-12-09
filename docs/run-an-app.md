# Run an app

This guide runs a project that keeps related records. It starts the Weave server on the requests template, signs in, adds contacts, requests and messages, and moves between screens. The server stores the records in a SQLite file and serves the project in the browser.

## 1. Prepare a copy of the project

From the Weave repository, with Node 26, run `npm ci` and then `npm run build:packages`.

Copy the `templates/requests` folder into a working folder. Its project declares three objects: a contact, a request that links to a contact, and a message that links to a request. It has two screens, **Requests** and **Contacts**, each with a browse block.

## 2. Start the server

`@chouket/weave-server` is published from version 0.5.0; the screens and links of this guide need 0.6.0. Install it in the working folder:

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

## 4. Add and browse records

The page opens on the first screen, **Requests**, shown as tabs above the content. The address follows what you see: `?screen=contacts&record=<id>`. You can bookmark it, reload it, and use the browser's back and forward buttons.

1. Open **Contacts** and add a contact with the **New contact** form. It appears in the list, named by its `name` (the contact's `title`).
2. Choose the contact in the list. From 900 px wide, its details open beside the list; on a narrower screen they replace it, with a link back. Under the details, **New request** adds a request that is already linked to this contact, and **Contact requests** lists its requests.
3. Choose a request there to open it on the **Requests** screen. It shows the request, its contact (read only, a link to the contact), its messages as a stack of cards, and **New message** to add one.
4. On **Requests**, the status buttons above the list narrow it to one status and show how many requests each holds; the first button shows them all. On **Contacts**, the search field looks in the text fields (name, e-mail, phone and so on). The lists show 50 records at a time, with **Show more** for the next ones.
5. In a record's details, **Edit** turns the fields into a form and **Save** stores them; **Delete** asks for confirmation in place.
6. Try to delete a contact that has a request: the server refuses and the page shows "Contact is linked from 1 record: it cannot be deleted." Records are never deleted along with the ones that point to them. Delete or reassign the requests first, then the contact can go.

Stop the server with `Ctrl+C` and start it again: the records are still there.

The same records are available to scripts, with the token as a bearer credential. `GET /api/records/request?where.status=New&sort=-created&limit=20` returns the newest new requests as a JSON array, and the `X-Total-Count` header gives how many match. The routes and their parameters are in the [API reference](api-reference.md#record-routes).

The server runs no project code, so form blocks (their flows and actions) do not run there: submitting a form ends on its failure feedback. List, browse, record, related and entry blocks work, since the server stores their records.

## 5. Choose the address

The server listens on `127.0.0.1`, so only the machine itself reaches it. To serve other machines, pass an address of the machine with `--host`, for example an address of a private network:

```sh
WEAVE_TOKEN="a secret of at least 32 characters" npx @chouket/weave-server --project weave.json --host 10.0.0.12
```

The server does not speak HTTPS. Before exposing it beyond a network you trust, put an HTTPS edge (a reverse proxy) in front of it; that edge is the host's job. The server never reads the forwarded-proto header from a client: set `WEAVE_TRUST_PROXY=1` (or pass `trustProxy: true`) once the edge overwrites it, and a request the edge reports as HTTPS then gets a session cookie marked `Secure`.

A wrong sign-in or a wrong bearer token always costs the same short delay. Past 10 wrong sign-ins or 100 wrong bearer tokens from one address in 10 minutes, the server answers 429 until the window passes; the right token always works.

## Change the model

The server checks model changes saved through its API (`PUT /api/project`). Renaming a label is free, and deleting a field hides its values without erasing them. While an object has records, the server refuses to delete it or to change the type of one of its fields, also when a deleted field comes back under the same key with another type: the record store remembers the type of every field key.

Editing `weave.json` by hand bypasses these checks; the server reads the file again on every request. The records of a removed object are kept but no page reaches them, and a retyped field shows its stored values as they were. The store keeps the type it remembered, so saves through the API that keep the new type are refused until the field has its former type again.

## Use your own storage

The server is one way to keep records. A React page can instead pass its own `records` adapter to `Page`; see [Build with Weave UI](weave-ui.md). From Node, `startServer` from `@chouket/weave-server` starts the same server in your process. The properties of the project are listed in the [API reference](api-reference.md#structure-of-weavejson).
