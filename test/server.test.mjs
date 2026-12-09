// The Weave server: sign-in, the project and record API, the SQLite store and the static client.
import test from "node:test";
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { startServer } from "../packages/server/index.mjs";
import { openStore } from "../packages/server/store.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const token = randomBytes(30).toString("base64url");
const json = { "Content-Type": "application/json" };
const bearer = { Authorization: `Bearer ${token}` };
const limit = 1024 * 1024;

/** A temp copy of a template with a client folder; the server starts on demand and stops after the test. */
async function workspace(t, template = "bookings") {
  const dir = await mkdtemp(join(tmpdir(), "weave-server-test-"));
  const projectFile = join(dir, "weave.json");
  const dataFile = join(dir, "weave-data.sqlite");
  const clientDir = join(dir, "client");
  await cp(join(root, "templates", template, "weave.json"), projectFile);
  await mkdir(join(clientDir, "assets"), { recursive: true });
  await writeFile(join(clientDir, "index.html"), "<!doctype html><title>Weave client</title>\n");
  await writeFile(join(clientDir, "assets", "app.js"), "console.log('app');\n");
  // A file next to the client folder that must never be served.
  await writeFile(join(dir, "package.json"), '{ "secret": "outside the client folder" }\n');
  const running = [];
  t.after(async () => {
    // Copy: closing a server removes it from `running`, which would skip the next one.
    for (const server of [...running]) await server.close();
    await rm(dir, { recursive: true, force: true });
  });
  const start = async (options = {}) => {
    const server = await startServer({ projectFile, dataFile, token, clientDir, ...options });
    running.push(server);
    const stop = server.close;
    server.close = async () => {
      running.splice(running.indexOf(server), 1);
      await stop();
    };
    return server;
  };
  return { dir, projectFile, dataFile, clientDir, start };
}

/** Sends a request with the path exactly as given (fetch would normalize `..`). */
function raw(url, path, { method = "GET", headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const { hostname, port } = new URL(url);
    const outgoing = request({ hostname, port, path, method, headers }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () =>
        resolve({ status: response.statusCode, headers: response.headers, text: Buffer.concat(chunks).toString("utf8") }),
      );
      response.on("error", reject);
    });
    outgoing.on("error", reject);
    if (typeof body === "function") body(outgoing);
    else outgoing.end(body);
  });
}

const protectedRoutes = [
  ["GET", "/api/project"],
  ["PUT", "/api/project"],
  ["GET", "/api/records/booking"],
  ["POST", "/api/records/booking"],
  ["GET", "/api/records/booking/counts?field=status"],
  ["GET", "/api/records/booking/00000000-0000-4000-8000-000000000000"],
  ["PUT", "/api/records/booking/00000000-0000-4000-8000-000000000000"],
  ["DELETE", "/api/records/booking/00000000-0000-4000-8000-000000000000"],
  ["DELETE", "/api/session"],
];

/** Calls the API with the bearer token; the body is sent and read as JSON. */
async function call(url, method, path, body) {
  const response = await fetch(url + path, {
    method,
    headers: { ...json, ...bearer },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : undefined };
}

/** Creates a record and returns it. */
async function create(url, object, values) {
  const created = await call(url, "POST", `/api/records/${object}`, values);
  assert.equal(created.status, 201, JSON.stringify(created.body));
  return created.body;
}

async function signIn(url, headers = {}) {
  const response = await fetch(`${url}/api/session`, {
    method: "POST",
    headers: { ...json, ...headers },
    body: JSON.stringify({ token }),
  });
  assert.equal(response.status, 204);
  const [cookie] = response.headers.getSetCookie();
  return { cookie, session: cookie.split(";")[0] };
}

test("every API route refuses without credentials", async (t) => {
  const { start, projectFile } = await workspace(t);
  const { url } = await start();
  const before = await readFile(projectFile);
  const attempts = {
    "no credentials": {},
    "wrong bearer": { Authorization: `Bearer ${randomBytes(30).toString("base64url")}` },
    "short token": { Authorization: "Bearer x" },
    "token prefix": { Authorization: `Bearer ${token.slice(0, -1)}` },
    "token without scheme": { Authorization: token },
    "forged cookie": { Cookie: `weave_session=${randomBytes(32).toString("base64url")}` },
  };
  for (const [name, headers] of Object.entries(attempts)) {
    for (const [method, path] of [...protectedRoutes, ["GET", "/api/unknown"], ["GET", "/api"]]) {
      const body = method === "PUT" || method === "POST" ? JSON.stringify({ client: "A", date: "2026-12-12" }) : undefined;
      const response = await fetch(url + path, { method, headers: { ...json, ...headers }, body });
      assert.equal(response.status, 401, `${name}: ${method} ${path}`);
      assert.equal(typeof (await response.json()).error, "string");
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    }
  }
  // Credentials are checked before the content type and before the body.
  const plain = await fetch(`${url}/api/project`, { method: "PUT", headers: { "Content-Type": "text/plain" }, body: "x" });
  assert.equal(plain.status, 401);
  const huge = await fetch(`${url}/api/records/booking`, { method: "POST", headers: json, body: "x".repeat(limit + 1) });
  assert.equal(huge.status, 401);

  assert.deepEqual(await readFile(projectFile), before);
  const listed = await fetch(`${url}/api/records/booking`, { headers: bearer });
  assert.deepEqual(await listed.json(), []);
});

test("a token signs in and the session reaches the API", async (t) => {
  const { start } = await workspace(t);
  // A trusted edge: this server marks the cookie Secure on X-Forwarded-Proto: https.
  const { url } = await start({ trustProxy: true });

  const wrong = await fetch(`${url}/api/session`, {
    method: "POST",
    headers: json,
    body: JSON.stringify({ token: randomBytes(30).toString("base64url") }),
  });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.headers.getSetCookie(), []);
  const missing = await fetch(`${url}/api/session`, { method: "POST", headers: json, body: "{}" });
  assert.equal(missing.status, 401);

  const { cookie, session } = await signIn(url);
  const attributes = cookie.split(";").map((part) => part.trim());
  assert.match(attributes[0], /^weave_session=[A-Za-z0-9_-]{43}$/);
  for (const attribute of ["HttpOnly", "SameSite=Strict", "Path=/"]) assert.ok(attributes.includes(attribute), attribute);
  assert.ok(!attributes.includes("Secure"), "Secure only over HTTPS");

  const project = await fetch(`${url}/api/project`, { headers: { Cookie: `theme=dark; ${session}` } });
  assert.equal(project.status, 200);
  assert.equal((await project.json()).name, "Bookings");

  // A trusted edge's X-Forwarded-Proto marks the cookie Secure.
  const secure = await signIn(url, { "X-Forwarded-Proto": "https" });
  assert.ok(secure.cookie.split(";").map((part) => part.trim()).includes("Secure"));
  assert.notEqual(secure.session, session);
  // Without trustProxy, a client-supplied X-Forwarded-Proto changes nothing.
  const { url: untrustedUrl } = await start();
  const untrusted = await signIn(untrustedUrl, { "X-Forwarded-Proto": "https" });
  assert.ok(!untrusted.cookie.split(";").map((part) => part.trim()).includes("Secure"));

  const byBearer = await fetch(`${url}/api/project`, { headers: bearer });
  assert.equal(byBearer.status, 200);

  const signOut = await fetch(`${url}/api/session`, { method: "DELETE", headers: { Cookie: session } });
  assert.equal(signOut.status, 204);
  const [cleared] = signOut.headers.getSetCookie();
  assert.match(cleared, /^weave_session=;/);
  assert.match(cleared, /Max-Age=0/);
  const after = await fetch(`${url}/api/project`, { headers: { Cookie: session } });
  assert.equal(after.status, 401);
  const other = await fetch(`${url}/api/project`, { headers: { Cookie: secure.session } });
  assert.equal(other.status, 200, "signing out ends only that session");
});

test("wrong sign-ins are throttled and every response carries framing headers", async (t) => {
  const { start } = await workspace(t);
  const { url } = await start();
  for (let attempt = 1; attempt <= 10; attempt++) {
    const response = await fetch(`${url}/api/session`, {
      method: "POST",
      headers: json,
      body: JSON.stringify({ token: randomBytes(30).toString("base64url") }),
    });
    assert.equal(response.status, 401, `attempt ${attempt}`);
  }
  const refused = await fetch(`${url}/api/session`, {
    method: "POST",
    headers: json,
    body: JSON.stringify({ token: randomBytes(30).toString("base64url") }),
  });
  assert.equal(refused.status, 429);
  // The right token still signs in: the throttle slows guessing, it does not lock out.
  const { cookie } = await signIn(url);
  assert.match(cookie, /^weave_session=/);

  for (const path of ["/", "/api/project"]) {
    const response = await fetch(url + path);
    assert.equal(response.headers.get("x-frame-options"), "DENY", path);
    assert.equal(response.headers.get("cross-origin-opener-policy"), "same-origin", path);
    assert.equal(response.headers.get("cross-origin-resource-policy"), "same-origin", path);
  }
  // The client pages carry a CSP header (the <meta> policy cannot set frame-ancestors); API answers do not need one.
  const page = await fetch(url + "/");
  assert.match(page.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  const api = await fetch(url + "/api/project");
  assert.equal(api.headers.get("content-security-policy"), null);
});

test("wrong bearer tokens are throttled like wrong sign-in tokens", async (t) => {
  const { start } = await workspace(t);
  const { url } = await start();
  const wrong = { Authorization: `Bearer ${randomBytes(30).toString("base64url")}` };
  // The failure is counted before its delay, so concurrent attempts all register at once.
  const responses = await Promise.all(Array.from({ length: 101 }, () => fetch(`${url}/api/project`, { headers: wrong })));
  const statuses = responses.map((response) => response.status);
  assert.equal(statuses.filter((status) => status === 429).length, 1, "exactly the 101st attempt is refused");
  assert.equal(statuses.filter((status) => status === 401).length, 100);
  const right = await fetch(`${url}/api/project`, { headers: bearer });
  assert.equal(right.status, 200, "the right token is never locked out");
});

const minute = 60 * 1000;
const hour = 60 * minute;
const day = 24 * hour;

/** A clock the server reads through its `now` option; tests move it forward. */
function clock() {
  const time = { now: Date.UTC(2026, 0, 1) };
  return { time, now: () => time.now };
}

test("a session ends after 12 idle hours", async (t) => {
  const { start } = await workspace(t);
  const { time, now } = clock();
  const { url } = await start({ now });
  const { session } = await signIn(url);
  const project = () => fetch(`${url}/api/project`, { headers: { Cookie: session } });

  time.now += 11 * hour + 59 * minute;
  assert.equal((await project()).status, 200);
  time.now += 11 * hour + 59 * minute;
  assert.equal((await project()).status, 200, "each request restarts the idle time");
  time.now += 12 * hour + minute;
  assert.equal((await project()).status, 401);
  time.now -= 12 * hour;
  assert.equal((await project()).status, 401, "an expired session is forgotten");
});

test("a session ends 7 days after sign-in", async (t) => {
  const { start } = await workspace(t);
  const { time, now } = clock();
  const { url } = await start({ now });
  const signedIn = time.now;
  const { session } = await signIn(url);

  for (;;) {
    time.now += 6 * hour;
    const response = await fetch(`${url}/api/project`, { headers: { Cookie: session } });
    if (time.now - signedIn < 7 * day) {
      assert.equal(response.status, 200, `${(time.now - signedIn) / hour} h after sign-in`);
    } else {
      assert.equal(response.status, 401, `${(time.now - signedIn) / hour} h after sign-in`);
      break;
    }
  }
});

test("the session cookie carries its lifetime", async (t) => {
  const { start } = await workspace(t);
  const { url } = await start();
  const { cookie } = await signIn(url);
  assert.ok(cookie.split(";").map((part) => part.trim()).includes("Max-Age=604800"), cookie);
});

test("a bearer request does not open a session", async (t) => {
  const { start } = await workspace(t);
  const { time, now } = clock();
  const { url } = await start({ now });
  const { session } = await signIn(url);

  time.now += 11 * hour;
  const byBearer = await fetch(`${url}/api/project`, { headers: { ...bearer, Cookie: session } });
  assert.equal(byBearer.status, 200);
  assert.deepEqual(byBearer.headers.getSetCookie(), []);
  time.now += 2 * hour;
  const byCookie = await fetch(`${url}/api/project`, { headers: { Cookie: session } });
  assert.equal(byCookie.status, 401, "the bearer request did not extend the session");
});

test("records are stored, listed and survive a restart", async (t) => {
  const { start } = await workspace(t);
  const first = await start();
  const created = [];
  for (const values of [
    { client: "A. Martin", date: "2026-12-12", status: "Pending" },
    { client: "B. Dubois", date: "2026-12-13", status: "" },
  ]) {
    const response = await fetch(`${first.url}/api/records/booking`, {
      method: "POST",
      headers: { ...json, ...bearer },
      body: JSON.stringify(values),
    });
    assert.equal(response.status, 201);
    const record = await response.json();
    assert.match(record.id, /^[0-9a-f-]{36}$/);
    assert.ok(!Number.isNaN(Date.parse(record.created)));
    created.push(record);
  }
  assert.deepEqual(created[0].values, { client: "A. Martin", date: "2026-12-12", status: "Pending" });
  assert.deepEqual(created[1].values, { client: "B. Dubois", date: "2026-12-13" });
  await first.close();

  const second = await start();
  const response = await fetch(`${second.url}/api/records/booking`, { headers: bearer });
  assert.equal(response.status, 200);
  const listed = await response.json();
  const order = (records) => records.toSorted((a, b) => a.created.localeCompare(b.created) || a.id.localeCompare(b.id));
  assert.deepEqual(listed, order(created));

  for (const object of ["nothing", "__proto__", "constructor", "toString"]) {
    const unknown = await fetch(`${second.url}/api/records/${object}`, { headers: bearer });
    assert.equal(unknown.status, 404, object);
    const posted = await fetch(`${second.url}/api/records/${object}`, {
      method: "POST",
      headers: { ...json, ...bearer },
      body: JSON.stringify({ client: "A" }),
    });
    assert.equal(posted.status, 404, object);
  }
});

test("invalid records are refused and nothing is stored", async (t) => {
  const { start } = await workspace(t);
  const { url } = await start();
  const refusals = [
    [{ date: "2026-12-12" }, /Client/],
    [{ client: "A. Martin", date: "2026-02-30" }, /Date/],
    [{ client: "A. Martin", date: "2026-12-12", status: "Maybe" }, /Status/],
    [{ client: "A. Martin", date: "2026-12-12", room: "4" }, /room/],
    [["A. Martin"], /Booking/],
  ];
  for (const [values, field] of refusals) {
    const response = await fetch(`${url}/api/records/booking`, {
      method: "POST",
      headers: { ...json, ...bearer },
      body: JSON.stringify(values),
    });
    assert.equal(response.status, 400, JSON.stringify(values));
    assert.match((await response.json()).error, field);
  }
  const malformed = await fetch(`${url}/api/records/booking`, {
    method: "POST",
    headers: { ...json, ...bearer },
    body: "{ client:",
  });
  assert.equal(malformed.status, 400);
  const listed = await fetch(`${url}/api/records/booking`, { headers: bearer });
  assert.deepEqual(await listed.json(), []);
});

test("a refused model change leaves the file untouched", async (t) => {
  const { start, projectFile } = await workspace(t);
  const { url } = await start();
  const project = await (await fetch(`${url}/api/project`, { headers: bearer })).json();
  const changed = structuredClone(project);
  changed.data.booking.fields.client.type = "number";

  // Without records the change is accepted.
  const free = await fetch(`${url}/api/project`, { method: "PUT", headers: { ...json, ...bearer }, body: JSON.stringify(changed) });
  assert.equal(free.status, 200);
  assert.equal((await free.json()).data.booking.fields.client.type, "number");
  const restored = await fetch(`${url}/api/project`, { method: "PUT", headers: { ...json, ...bearer }, body: JSON.stringify(project) });
  assert.equal(restored.status, 200);

  const record = await fetch(`${url}/api/records/booking`, {
    method: "POST",
    headers: { ...json, ...bearer },
    body: JSON.stringify({ client: "A. Martin", date: "2026-12-12" }),
  });
  assert.equal(record.status, 201);
  const before = await readFile(projectFile);
  const refused = await fetch(`${url}/api/project`, { method: "PUT", headers: { ...json, ...bearer }, body: JSON.stringify(changed) });
  assert.equal(refused.status, 409);
  assert.equal((await refused.json()).error, "Booking · Client has records: its type cannot change.");
  assert.deepEqual(await readFile(projectFile), before);

  const invalid = await fetch(`${url}/api/project`, {
    method: "PUT",
    headers: { ...json, ...bearer },
    body: JSON.stringify({ version: 9 }),
  });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error, "Unknown project format.");
  assert.deepEqual(await readFile(projectFile), before);
});

test("a field removed then added back keeps its type while its object has records", async (t) => {
  const { start, projectFile } = await workspace(t);
  let { url, close } = await start();
  const put = (body) =>
    fetch(`${url}/api/project`, { method: "PUT", headers: { ...json, ...bearer }, body: JSON.stringify(body) });
  const project = await (await fetch(`${url}/api/project`, { headers: bearer })).json();
  const withoutStatus = structuredClone(project);
  delete withoutStatus.data.booking.fields.status;
  withoutStatus.screens.main.blocks[0].columns = ["client", "date"];
  withoutStatus.screens.main.blocks[1].fields = ["client", "date"];
  const retyped = structuredClone(project);
  retyped.data.booking.fields.status = { label: "Status", type: "number" };

  // Without records, removing a field and adding it back with another type is allowed.
  assert.equal((await put(withoutStatus)).status, 200);
  assert.equal((await put(retyped)).status, 200);
  assert.equal((await put(project)).status, 200);

  const record = await fetch(`${url}/api/records/booking`, {
    method: "POST",
    headers: { ...json, ...bearer },
    body: JSON.stringify({ client: "A. Martin", date: "2026-12-12", status: "Pending" }),
  });
  assert.equal(record.status, 201);
  assert.equal((await put(withoutStatus)).status, 200);
  // The remembered type outlives a restart.
  await close();
  ({ url, close } = await start());
  const before = await readFile(projectFile);
  const refused = await put(retyped);
  assert.equal(refused.status, 409);
  assert.equal((await refused.json()).error, "Booking · Status has records: its type cannot change.");
  assert.deepEqual(await readFile(projectFile), before);

  // Added back with the same type, the field shows its stored values again.
  assert.equal((await put(project)).status, 200);
  const [stored] = await (await fetch(`${url}/api/records/booking`, { headers: bearer })).json();
  assert.equal(stored.values.status, "Pending");

  // A retype made by hand in the file is not remembered at the next start: saves stay refused.
  await close();
  await writeFile(projectFile, JSON.stringify(retyped));
  ({ url, close } = await start());
  assert.equal((await put(retyped)).status, 409);
});

test("a saved v3 project round-trips", async (t) => {
  const { start, projectFile } = await workspace(t);
  const { url } = await start();
  const v2 = JSON.parse(await readFile(join(root, "templates/contact-page/weave.json"), "utf8"));
  const v3 = { ...v2, version: 3, groups: {} };
  const saved = await fetch(`${url}/api/project`, { method: "PUT", headers: { ...json, ...bearer }, body: JSON.stringify(v3) });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).version, 5);

  const project = await (await fetch(`${url}/api/project`, { headers: bearer })).json();
  assert.equal(project.version, 5);
  assert.deepEqual(project.data, {});
  assert.deepEqual(project.screens.main.blocks, v3.blocks);
  assert.deepEqual(project.flows, v3.flows);
  const onDisk = JSON.parse(await readFile(projectFile, "utf8"));
  assert.equal(onDisk.version, 5);
  assert.deepEqual(onDisk.screens.main.blocks, v3.blocks);
});

test("a saved v4 project round-trips", async (t) => {
  const { start, projectFile } = await workspace(t, "requests");
  const { url } = await start();
  const v4 = JSON.parse(await readFile(join(root, "templates/bookings/weave.json"), "utf8"));
  assert.equal(v4.version, 4);
  const saved = await call(url, "PUT", "/api/project", v4);
  assert.equal(saved.status, 200);
  assert.equal(saved.body.version, 5);

  const project = (await call(url, "GET", "/api/project")).body;
  assert.equal(project.version, 5);
  assert.deepEqual(Object.keys(project.screens), ["main"]);
  assert.equal(project.screens.main.label, v4.name);
  assert.deepEqual(project.screens.main.blocks, v4.blocks);
  assert.ok(!("blocks" in project));
  const onDisk = JSON.parse(await readFile(projectFile, "utf8"));
  assert.equal(onDisk.version, 5);
  assert.deepEqual(onDisk.screens.main.blocks, v4.blocks);
});

test("records are read, updated and deleted", async (t) => {
  const { start } = await workspace(t, "requests");
  const { url } = await start();
  const contact = await create(url, "contact", { name: "A. Martin", email: "a@example.org" });

  const read = await call(url, "GET", `/api/records/contact/${contact.id}`);
  assert.equal(read.status, 200);
  assert.deepEqual(read.body, contact);

  const updated = await call(url, "PUT", `/api/records/contact/${contact.id}`, { name: "A. Martin", email: "am@example.org", phone: "" });
  assert.equal(updated.status, 200);
  assert.deepEqual(updated.body, { id: contact.id, values: { name: "A. Martin", email: "am@example.org" }, created: contact.created });
  assert.deepEqual((await call(url, "GET", `/api/records/contact/${contact.id}`)).body, updated.body);

  const invalid = await call(url, "PUT", `/api/records/contact/${contact.id}`, { email: "x@example.org" });
  assert.equal(invalid.status, 400);
  assert.match(invalid.body.error, /Name/);
  assert.deepEqual((await call(url, "GET", `/api/records/contact/${contact.id}`)).body, updated.body);

  // Ids are matched exactly, and only within their object.
  for (const path of [
    `/api/records/contact/${contact.id.toUpperCase()}`,
    `/api/records/contact/${contact.id.slice(0, -1)}%25`,
    `/api/records/contact/%25`,
    `/api/records/request/${contact.id}`,
    `/api/records/contact/${contact.id}%20`,
  ]) {
    assert.equal((await call(url, "GET", path)).status, 404, path);
    assert.equal((await call(url, "PUT", path, { name: "B", email: "b@example.org" })).status, 404, path);
    assert.equal((await call(url, "DELETE", path)).status, 404, path);
  }
  assert.equal((await call(url, "GET", `/api/records/nothing/${contact.id}`)).status, 404);

  const deleted = await call(url, "DELETE", `/api/records/contact/${contact.id}`);
  assert.equal(deleted.status, 204);
  assert.equal(deleted.body, undefined);
  assert.equal((await call(url, "GET", `/api/records/contact/${contact.id}`)).status, 404);
  assert.equal((await call(url, "DELETE", `/api/records/contact/${contact.id}`)).status, 404);
  assert.equal((await call(url, "PUT", `/api/records/contact/${contact.id}`, { name: "A", email: "a" })).status, 404);
  assert.deepEqual((await call(url, "GET", "/api/records/contact")).body, []);
});

test("links must name an existing record", async (t) => {
  const { start } = await workspace(t, "requests");
  const { url } = await start();
  const contact = await create(url, "contact", { name: "A. Martin", email: "a@example.org" });
  const gone = await create(url, "contact", { name: "B. Dubois", email: "b@example.org" });
  assert.equal((await call(url, "DELETE", `/api/records/contact/${gone.id}`)).status, 204);
  const request = await create(url, "request", { subject: "Quote", contact: contact.id, status: "New" });
  const message = await create(url, "message", {
    request: request.id,
    author: "A. Martin",
    direction: "In",
    body: "Hello",
    date: "2026-12-08",
  });

  for (const id of [message.id, gone.id, "x", `${contact.id} `]) {
    const refused = await call(url, "POST", "/api/records/request", { subject: "Other", contact: id, status: "New" });
    assert.equal(refused.status, 400, id);
    assert.match(refused.body.error, /Contact: no such record/);
    const changed = await call(url, "PUT", `/api/records/request/${request.id}`, { subject: "Quote", contact: id, status: "New" });
    assert.equal(changed.status, 400, id);
    assert.match(changed.body.error, /Contact: no such record/);
  }
  const requests = (await call(url, "GET", "/api/records/request")).body;
  assert.deepEqual(requests, [request]);
  const messages = await call(url, "POST", "/api/records/message", {
    request: contact.id,
    author: "A",
    direction: "In",
    body: "x",
    date: "2026-12-08",
  });
  assert.equal(messages.status, 400);
  assert.match(messages.body.error, /Request: no such record/);
});

test("a linked record cannot be deleted", async (t) => {
  const { start } = await workspace(t, "requests");
  const { url } = await start();
  const contact = await create(url, "contact", { name: "A. Martin", email: "a@example.org" });
  const other = await create(url, "contact", { name: "B. Dubois", email: "b@example.org" });
  const first = await create(url, "request", { subject: "Quote", contact: contact.id, status: "New" });
  const second = await create(url, "request", { subject: "Visit", contact: other.id, status: "New" });
  // Moving a request to another contact moves its link.
  assert.equal((await call(url, "PUT", `/api/records/request/${second.id}`, { subject: "Visit", contact: contact.id, status: "New" })).status, 200);

  const refused = await call(url, "DELETE", `/api/records/contact/${contact.id}`);
  assert.equal(refused.status, 409);
  assert.match(refused.body.error, /Contact is linked from 2 records/);
  assert.equal(refused.body.error, "Contact is linked from 2 records: it cannot be deleted.");
  assert.equal((await call(url, "GET", `/api/records/contact/${contact.id}`)).status, 200);
  assert.equal((await call(url, "DELETE", `/api/records/contact/${other.id}`)).status, 204);

  assert.equal((await call(url, "DELETE", `/api/records/request/${first.id}`)).status, 204);
  assert.equal((await call(url, "DELETE", `/api/records/request/${second.id}`)).status, 204);
  assert.equal((await call(url, "DELETE", `/api/records/contact/${contact.id}`)).status, 204);
});

/** Two contacts and five requests, created in order. */
async function requestsFixture(url) {
  const martin = await create(url, "contact", { name: "A. Martin", email: "a@example.org" });
  const dubois = await create(url, "contact", { name: "B. Dubois", email: "b@example.org" });
  const requests = [];
  for (const [subject, contact, status] of [
    ["Kitchen quote", martin, "New"],
    ["Bathroom quote", dubois, "Closed"],
    ["Discount of 50% asked", dubois, "In progress"],
    ["Attic visit", martin, "New"],
    ["Cellar_door", dubois, "Closed"],
  ])
    requests.push(await create(url, "request", { subject, contact: contact.id, status }));
  return { martin, dubois, requests };
}

test("records are filtered, searched, sorted and paged", async (t) => {
  const { start } = await workspace(t, "requests");
  const { url } = await start();
  const { martin, dubois, requests } = await requestsFixture(url);
  const subjects = (response) => response.body.map((record) => record.values.subject);

  const all = await call(url, "GET", "/api/records/request");
  assert.deepEqual(all.body, requests);
  assert.equal(all.headers.get("x-total-count"), "5");

  const fresh = await call(url, "GET", "/api/records/request?where.status=New");
  assert.equal(fresh.status, 200);
  assert.deepEqual(subjects(fresh), ["Kitchen quote", "Attic visit"]);
  assert.equal(fresh.headers.get("x-total-count"), "2");
  const linked = await call(url, "GET", `/api/records/request?where.contact=${dubois.id}&where.status=Closed`);
  assert.deepEqual(subjects(linked), ["Bathroom quote", "Cellar_door"]);

  const found = await call(url, "GET", "/api/records/contact?q=MART");
  assert.deepEqual(found.body, [martin]);
  assert.equal(found.headers.get("x-total-count"), "1");
  assert.deepEqual(subjects(await call(url, "GET", "/api/records/request?q=quote&where.status=Closed")), ["Bathroom quote"]);

  assert.deepEqual(subjects(await call(url, "GET", "/api/records/request?sort=subject")), [
    "Attic visit",
    "Bathroom quote",
    "Cellar_door",
    "Discount of 50% asked",
    "Kitchen quote",
  ]);
  assert.deepEqual(subjects(await call(url, "GET", "/api/records/request?sort=-subject")), [
    "Kitchen quote",
    "Discount of 50% asked",
    "Cellar_door",
    "Bathroom quote",
    "Attic visit",
  ]);
  // Equal values keep creation order; `created` sorts by the creation time.
  assert.deepEqual(subjects(await call(url, "GET", "/api/records/request?sort=status")), [
    "Bathroom quote",
    "Cellar_door",
    "Discount of 50% asked",
    "Kitchen quote",
    "Attic visit",
  ]);
  assert.deepEqual((await call(url, "GET", "/api/records/request?sort=-created")).body, requests.toReversed());

  const page = await call(url, "GET", "/api/records/request?sort=subject&limit=2&offset=2");
  assert.deepEqual(subjects(page), ["Cellar_door", "Discount of 50% asked"]);
  assert.equal(page.headers.get("x-total-count"), "5");
  const past = await call(url, "GET", "/api/records/request?limit=2&offset=10");
  assert.deepEqual(past.body, []);
  assert.equal(past.headers.get("x-total-count"), "5");
  assert.deepEqual((await call(url, "GET", "/api/records/request?limit=0")).body, []);
});

test("counts cover every option", async (t) => {
  const { start } = await workspace(t, "requests");
  const { url } = await start();
  const { dubois } = await requestsFixture(url);

  const counts = await call(url, "GET", "/api/records/request/counts?field=status");
  assert.equal(counts.status, 200);
  assert.deepEqual(counts.body, { New: 2, "In progress": 1, Converted: 0, Closed: 2 });
  assert.deepEqual((await call(url, "GET", "/api/records/request/counts?field=status&q=QUOTE")).body, {
    New: 1,
    "In progress": 0,
    Converted: 0,
    Closed: 1,
  });
  assert.deepEqual((await call(url, "GET", `/api/records/request/counts?field=status&where.contact=${dubois.id}`)).body, {
    New: 0,
    "In progress": 1,
    Converted: 0,
    Closed: 2,
  });
  assert.deepEqual((await call(url, "GET", "/api/records/request/counts?field=source")).body, { Form: 0, "E-mail": 0 });

  for (const query of ["field=subject", "field=contact", "field=nope", "", "field=status&where.nope=x"]) {
    const refused = await call(url, "GET", `/api/records/request/counts?${query}`);
    assert.equal(refused.status, 400, query);
    assert.equal(typeof refused.body.error, "string");
  }
  assert.equal((await call(url, "GET", "/api/records/nothing/counts?field=status")).status, 404);
});

test("a record list holds 100 records by default and at most 500", async (t) => {
  const { start, dataFile } = await workspace(t, "requests");
  // Seeded through the store: 520 records through the API would be slow.
  const store = openStore(dataFile);
  for (let index = 0; index < 520; index++) store.create("contact", { name: `Contact ${index}`, email: "c@example.org" });
  store.close();
  const { url } = await start();

  const first = await call(url, "GET", "/api/records/contact");
  assert.equal(first.body.length, 100);
  assert.equal(first.headers.get("x-total-count"), "520");
  const capped = await call(url, "GET", "/api/records/contact?limit=100000");
  assert.equal(capped.status, 200);
  assert.equal(capped.body.length, 500);
  assert.equal(capped.headers.get("x-total-count"), "520");
  assert.equal((await call(url, "GET", "/api/records/contact?limit=500&offset=500")).body.length, 20);
});

test("queries refuse unknown fields and search literally", async (t) => {
  const { start } = await workspace(t, "requests");
  const { url } = await start();
  await requestsFixture(url);

  for (const [query, named] of [
    ["where.nope=x", /nope/],
    ["where.values=x", /values/],
    ["where.__proto__=x", /__proto__/],
    ["sort=values", /values/],
    ["sort=-nope", /nope/],
    ["sort=subject)--", /subject\)--/],
    ["limit=-1", /limit/],
    ["limit=1.5", /limit/],
    ["limit=x", /limit/],
    ["limit=", /limit/],
    ["offset=-2", /offset/],
    ["offset=99999999999999999999", /offset/],
  ]) {
    const refused = await call(url, "GET", `/api/records/request?${query}`);
    assert.equal(refused.status, 400, query);
    assert.match(refused.body.error, named, query);
  }

  const percent = await call(url, "GET", "/api/records/request?q=%25");
  assert.deepEqual(
    percent.body.map((record) => record.values.subject),
    ["Discount of 50% asked"],
  );
  const underscore = await call(url, "GET", "/api/records/request?q=_");
  assert.deepEqual(
    underscore.body.map((record) => record.values.subject),
    ["Cellar_door"],
  );
  for (const q of ["'", "\\", "\\%", "\"%", "' OR 1=1 --"]) {
    const response = await call(url, "GET", `/api/records/request?q=${encodeURIComponent(q)}`);
    assert.equal(response.status, 200, q);
    assert.deepEqual(response.body, [], q);
  }
  const quoted = await call(url, "GET", `/api/records/request?where.status=${encodeURIComponent("New' OR '1'='1")}`);
  assert.deepEqual(quoted.body, []);
});

test("oversized or non-JSON bodies are refused", async (t) => {
  const { start, projectFile } = await workspace(t);
  const { url } = await start();
  const before = await readFile(projectFile);
  const oversized = "x".repeat(limit + 1);

  for (const [path, headers] of [
    ["/api/session", json],
    ["/api/records/booking", { ...json, ...bearer }],
  ]) {
    const response = await raw(url, path, { method: "POST", headers: { ...headers, "Content-Length": oversized.length }, body: oversized });
    assert.equal(response.status, 413, path);
    assert.equal(typeof JSON.parse(response.text).error, "string");
  }
  // Without a declared length, the limit is enforced while the body streams in.
  const streamed = await raw(url, "/api/project", {
    method: "PUT",
    headers: { ...json, ...bearer, "Transfer-Encoding": "chunked" },
    body: (outgoing) => {
      const chunk = "x".repeat(64 * 1024);
      let sent = 0;
      const write = () => {
        while (sent <= limit) {
          sent += chunk.length;
          if (!outgoing.write(chunk)) return outgoing.once("drain", write);
        }
        outgoing.end();
      };
      outgoing.on("error", () => {});
      write();
    },
  });
  assert.equal(streamed.status, 413);
  assert.deepEqual(await readFile(projectFile), before);

  const exactly = JSON.stringify({ client: "A".repeat(limit - 40), date: "2026-12-12" });
  assert.ok(exactly.length <= limit);
  const accepted = await fetch(`${url}/api/records/booking`, { method: "POST", headers: { ...json, ...bearer }, body: exactly });
  assert.equal(accepted.status, 201);

  for (const type of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data; boundary=x", undefined]) {
    const headers = { ...bearer, ...(type ? { "Content-Type": type } : {}) };
    const response = await fetch(`${url}/api/records/booking`, {
      method: "POST",
      headers,
      body: new Blob([JSON.stringify({ client: "A", date: "2026-12-12" })]),
    });
    assert.equal(response.status, 415, String(type));
  }
  const signInAsForm = await fetch(`${url}/api/session`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ token }) });
  assert.equal(signInAsForm.status, 415);
  const charset = await fetch(`${url}/api/records/booking`, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8", ...bearer },
    body: JSON.stringify({ client: "B", date: "2026-12-12" }),
  });
  assert.equal(charset.status, 201);
});

/**
 * Sends a request head over a plain socket, so a reset shows up as it happens. `answered` resolves
 * with the status and body once the answer is complete, while the request body may still be unsent;
 * `errors` collects socket errors (a reset while sending), `closed` resolves when the socket closes.
 */
function opened(url, head) {
  const { hostname, port } = new URL(url);
  // Half-open: the client keeps sending after the server has finished its answer, as real clients do.
  const socket = connect({ host: hostname, port, allowHalfOpen: true });
  const errors = [];
  socket.on("error", (error) => errors.push(error));
  const closed = new Promise((done) => socket.on("close", done));
  // The server has finished its side of the connection.
  const ended = new Promise((done) => socket.on("end", done));
  let received = "";
  const answered = new Promise((done) => {
    socket.setEncoding("utf8").on("data", (text) => {
      received += text;
      const end = received.indexOf("\r\n\r\n");
      const length = Number(/^content-length:\s*(\d+)/im.exec(received.slice(0, end))?.[1]);
      if (end >= 0 && received.length >= end + 4 + length) {
        done({ status: Number(received.split(" ", 2)[1]), text: received.slice(end + 4, end + 4 + length) });
      }
    });
  });
  socket.write(`${head.join("\r\n")}\r\n\r\n`);
  return { socket, errors, closed, ended, answered };
}

test("a refused body is read to its end, so a client still sending gets its answer and no reset", { timeout: 15_000 }, async (t) => {
  const { start } = await workspace(t);
  const { url } = await start();
  const chunk = "x".repeat(64 * 1024);
  const size = limit + chunk.length;
  const host = `Host: ${new URL(url).host}`;
  const auth = `Authorization: ${bearer.Authorization}`;
  for (const [type, status, credentials] of [
    ["application/json", 413, [auth]],
    ["text/plain", 415, [auth]],
    ["application/json", 401, []],
  ]) {
    const head = ["POST /api/records/booking HTTP/1.1", host, ...credentials, `Content-Type: ${type}`, `Content-Length: ${size}`];
    const { socket, errors, closed, answered } = opened(url, head);
    // The answer comes before any byte of the body is sent.
    const answer = await answered;
    assert.equal(answer.status, status);
    assert.equal(typeof JSON.parse(answer.text).error, "string");
    // The client then sends its whole body, slowly: the server keeps reading it instead of resetting.
    for (let sent = 0; sent < size; sent += chunk.length) {
      socket.write(chunk);
      await new Promise((done) => setTimeout(done, 2));
    }
    socket.end();
    await closed;
    assert.deepEqual(errors, [], type);
  }
});

test("a client that keeps streaming a refused body is cut off", { timeout: 15_000 }, async (t) => {
  const { start } = await workspace(t);
  const { url } = await start();
  const head = [
    "PUT /api/project HTTP/1.1",
    `Host: ${new URL(url).host}`,
    `Authorization: ${bearer.Authorization}`,
    "Content-Type: application/json",
    "Transfer-Encoding: chunked",
  ];
  const { socket, closed, answered } = opened(url, head);
  const chunk = `${(64 * 1024).toString(16)}\r\n${"x".repeat(64 * 1024)}\r\n`;
  let sent = 0;
  let open = true;
  closed.then(() => (open = false));
  const write = () => {
    while (open) {
      sent += chunk.length;
      if (!socket.write(chunk)) return void socket.once("drain", write);
    }
  };
  write();
  assert.equal((await answered).status, 413);
  await closed;
  // A sanity bound only: the server read at most the limit and its 4 MiB drain, but loopback socket
  // buffers on both sides can hold several MiB more. The timeout is what catches an unbounded drain.
  assert.ok(sent < 64 * limit, `${sent} bytes were sent before the cut`);
});

test("a declared body the drain could never take is not waited for", { timeout: 15_000 }, async (t) => {
  const { start } = await workspace(t);
  const { url } = await start();
  const host = `Host: ${new URL(url).host}`;
  // Larger than the 4 MiB the server would read after its answer.
  const size = 4 * limit + 1;
  for (const [status, credentials] of [
    [401, []],
    [413, [`Authorization: ${bearer.Authorization}`]],
  ]) {
    const head = ["POST /api/records/booking HTTP/1.1", host, ...credentials, "Content-Type: application/json", `Content-Length: ${size}`];
    const { socket, ended, answered } = opened(url, head);
    const begun = performance.now();
    assert.equal((await answered).status, status);
    // The server closes its side at once instead of waiting out its 2 second drain.
    await ended;
    const waited = performance.now() - begun;
    assert.ok(waited < 1000, `closed after ${Math.round(waited)} ms`);
    socket.destroy();
  }
});

test("the server refuses a short token before listening", async (t) => {
  const { start, dataFile } = await workspace(t);
  for (const short of [undefined, "", "x".repeat(31)]) {
    await assert.rejects(start({ token: short }), /at least 32 characters/);
  }
  assert.equal(existsSync(dataFile), false, "the store is not opened");
  const { url } = await start({ token: "x".repeat(32) });
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);
});

test("static files stay inside the client folder", async (t) => {
  const { start, dir } = await workspace(t);
  const { url } = await start();

  const index = await fetch(`${url}/`);
  assert.equal(index.status, 200);
  assert.match(index.headers.get("content-type"), /^text\/html/);
  assert.equal(index.headers.get("x-content-type-options"), "nosniff");
  assert.match(await index.text(), /Weave client/);
  const script = await fetch(`${url}/assets/app.js`);
  assert.match(script.headers.get("content-type"), /^text\/javascript/);
  assert.equal(await script.text(), "console.log('app');\n");
  const deep = await fetch(`${url}/bookings/new`);
  assert.equal(deep.status, 200);
  assert.match(await deep.text(), /Weave client/);

  for (const path of [
    "/../package.json",
    "/%2e%2e/package.json",
    "/%2E%2E/package.json",
    "/..%2fpackage.json",
    "/%2e%2e%2fpackage.json",
    "/assets/../../package.json",
    "/assets/%2e%2e/%2e%2e/package.json",
    "/..%5cpackage.json",
    `/${encodeURIComponent(join(dir, "package.json"))}`,
    `/${join(dir, "package.json")}`,
    "/%00",
    "/%E0%A4%A",
  ]) {
    const response = await raw(url, path);
    assert.ok(response.status === 404 || (response.status === 200 && /Weave client/.test(response.text)), `${path}: ${response.status}`);
    assert.doesNotMatch(response.text, /outside the client folder/, path);
  }
});

test("a missing client folder answers 404 without stopping the server", async (t) => {
  const { start, dir } = await workspace(t);
  const { url } = await start({ clientDir: join(dir, "not-built") });
  assert.equal((await fetch(`${url}/`)).status, 404);
  assert.equal((await fetch(`${url}/api/project`, { headers: bearer })).status, 200);
});

test("without a client folder the server serves its built client under a strict self-only CSP", async (t) => {
  const { start } = await workspace(t);
  // Through start(), so the server closes before its folder is removed: Windows cannot delete an open database.
  const server = await start({ clientDir: undefined });
  const response = await fetch(`${server.url}/bookings`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'self'; [^"]*object-src 'none'; base-uri 'none'"/);
  const script = /<script type="module"[^>]* src="([^"]+)"/.exec(html);
  assert.ok(script, "the client has no module script");
  assert.equal((await fetch(new URL(script[1], `${server.url}/`))).status, 200);
});

test("closing a server twice, even at once, stops it once", async (t) => {
  const { projectFile, dataFile } = await workspace(t);
  const server = await startServer({ projectFile, dataFile, token });
  await Promise.all([server.close(), server.close()]);
  await server.close();
});

test("weave-server starts from WEAVE_TOKEN and refuses a short one", async (t) => {
  const { projectFile, dir } = await workspace(t);
  const cli = join(root, "packages/server/cli.mjs");
  const failed = await promisify(execFile)(process.execPath, [cli, "--project", projectFile], {
    env: { ...process.env, WEAVE_TOKEN: "short" },
  }).catch((error) => error);
  assert.equal(failed.code, 1);
  assert.match(failed.stderr, /at least 32 characters/);

  const child = spawn(process.execPath, [cli, "--project", projectFile, "--port", "0"], {
    env: { ...process.env, WEAVE_TOKEN: token },
    stdio: ["ignore", "pipe", "pipe"],
  });
  t.after(() => child.kill());
  let output = "";
  const url = await new Promise((resolve, reject) => {
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const match = /Weave server: (http:\/\/127\.0\.0\.1:\d+)\n/.exec(output);
      if (match) resolve(match[1]);
    });
    child.on("exit", (code) => reject(Error(`exited with ${code}: ${output}`)));
  });
  const response = await fetch(`${url}/api/project`, { headers: bearer });
  assert.equal(response.status, 200);
  assert.ok(existsSync(join(dir, "weave-data.sqlite")), "the data file defaults to the project folder");
  const exited = new Promise((resolve) => child.on("exit", (code, signal) => resolve(code ?? signal)));
  child.kill("SIGTERM");
  // Windows has no signals: kill() ends the process at once, so only POSIX systems can show the clean exit.
  if (process.platform === "win32") await exited;
  else assert.equal(await exited, 0);
});
