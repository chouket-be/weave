// The Weave server: one project, its records and the browser client, behind a token.
// Security rules (see the server section of the documentation): token of at least 32 characters
// compared in constant time; the API takes `Authorization: Bearer <token>` or a session cookie;
// credentials are checked before routing and before any body is read; bodies are JSON only, at
// most 1 MiB, counted while they stream in; static files never leave the client folder.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { modelChangeIssue, validate, validateRecord } from "@chouket/weave";
import { readProject, saveProject } from "@chouket/weave/node";
import { openStore } from "./store.mjs";

const minimumToken = 32;
const bodyLimit = 1024 * 1024;
// After an answer to a body left unread, at most this much more is read (and dropped) for this long.
const drainLimit = 4 * bodyLimit;
const drainTime = 2000;
const sessionCookie = "weave_session";
/** A session ends after this long without an authenticated request (milliseconds). */
export const sessionIdle = 12 * 60 * 60 * 1000;
/** A session ends this long after sign-in, even when it stays in use (milliseconds). */
export const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
/** Wrong sign-in attempts per remote address allowed in a window before the server answers 429. */
const signInFailureLimit = 10;
/** Wrong bearer tokens per remote address allowed in the same window (bearer is checked on every route). */
const bearerFailureLimit = 100;
/** The window of refused credential attempts, in milliseconds. */
const signInFailureWindow = 10 * 60 * 1000;
/** A wrong token always costs this long, so attempts cannot be told apart by timing. */
const signInFailureDelay = 250;
/** Past this many tracked addresses, expired entries are swept on the next failure. */
const failureMapLimit = 10000;
/** @type {Record<string, string>} */
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

class HttpError extends Error {
  /** @param {number} status @param {string} message */
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** @param {string} text */
const sha256 = (text) => createHash("sha256").update(text).digest();

/**
 * @typedef {object} ServerOptions
 * @property {string} projectFile The `weave.json` served and saved.
 * @property {string} [dataFile] The SQLite record store; `weave-data.sqlite` next to the project by default.
 * @property {string} token The secret that signs in, at least 32 characters.
 * @property {string} [host] Address to listen on; `127.0.0.1` by default.
 * @property {number} [port] Port to listen on; `0` picks a free port.
 * @property {string} [clientDir] Folder of the browser client; the package's built client (`dist/client`) by default.
 * @property {() => number} [now] The clock, in milliseconds; `Date.now` by default. Tests move it forward.
 * @property {boolean} [trustProxy] Trust the HTTPS edge's `X-Forwarded-Proto` header to mark the session cookie `Secure`; `false` by default, so a client header never sets it.
 */

/**
 * @typedef {object} RunningServer
 * @property {string} url Base URL, such as `http://127.0.0.1:4310`.
 * @property {() => Promise<void>} close Stops listening, waits for open requests, then closes the store; later calls wait for the same stop.
 */

/**
 * Starts the Weave server for one project.
 * @param {ServerOptions} options
 * @returns {Promise<RunningServer>}
 */
export async function startServer({
  projectFile,
  dataFile = join(dirname(projectFile), "weave-data.sqlite"),
  token,
  host = "127.0.0.1",
  port = 0,
  clientDir = builtClient(),
  now = Date.now,
  trustProxy = false,
}) {
  if (typeof token !== "string" || token.length < minimumToken) {
    throw Error(`The token (WEAVE_TOKEN) must be at least ${minimumToken} characters long.`);
  }
  // A missing or invalid project stops the start.
  const project = await readProject(projectFile);

  const expected = sha256(token);
  /** Hashing both sides keeps the comparison constant in time and silent about the length. @param {string} candidate */
  const isToken = (candidate) => timingSafeEqual(sha256(candidate), expected);
  /**
   * Live sessions by the SHA-256 (hex) of their id, which is never kept, with their sign-in and last-use times.
   * @type {Map<string, { created: number; used: number }>}
   */
  const sessions = new Map();
  /** @param {string} id */
  const sessionKey = (id) => sha256(id).toString("hex");
  /** Failed credential checks by remote address: `{ count, reset }`. */
  const signInFailures = new Map();
  /** The remote address as the throttle keys it: IPv4-mapped IPv6 normalized to IPv4. @param {import("node:http").IncomingMessage} request */
  const addressOf = (request) => (request.socket.remoteAddress ?? "").replace(/^::ffff:/i, "");
  /**
   * Counts one failed credential check for the request's address, answers 429 past `limit`,
   * and always waits the same delay, so a wrong token cannot be told apart by timing.
   * @param {import("node:http").IncomingMessage} request
   * @param {number} limit
   */
  const noteFailure = async (request, limit) => {
    const address = addressOf(request);
    const time = now();
    if (signInFailures.size > failureMapLimit)
      for (const [key, entry] of signInFailures) if (time >= entry.reset) signInFailures.delete(key);
    let entry = signInFailures.get(address);
    if (!entry || time >= entry.reset) entry = { count: 0, reset: time + signInFailureWindow };
    entry.count += 1;
    signInFailures.set(address, entry);
    if (entry.count > limit) throw new HttpError(429, "Too many attempts.");
    await new Promise((done) => setTimeout(done, signInFailureDelay));
  };

  const store = openStore(dataFile);
  try {
    // Types already remembered win: a field retyped by hand keeps the type its records were stored with.
    store.rememberTypes(project.data, false);
  } catch (error) {
    store.close();
    throw error;
  }
  // Changes run one after the other, so a model check and the save it allows see the same records.
  let queue = Promise.resolve();
  /** @template T @param {() => Promise<T>} task @returns {Promise<T>} */
  const exclusive = (task) => {
    const run = queue.then(task);
    queue = run.then(
      () => {},
      () => {},
    );
    return run;
  };

  /** @param {import("node:http").IncomingMessage} request */
  function authenticated(request) {
    const bearer = /^Bearer (.+)$/i.exec(request.headers.authorization ?? "");
    if (bearer && isToken(bearer[1])) return true;
    const time = now();
    let found = false;
    for (const id of sessionIds(request)) {
      const key = sessionKey(id);
      const session = sessions.get(key);
      if (!session) continue;
      if (time - session.used >= sessionIdle || time - session.created >= sessionLifetime) {
        sessions.delete(key);
        continue;
      }
      session.used = time;
      found = true;
    }
    return found;
  }

  /** @param {unknown} body */
  async function saveChecked(body) {
    let next;
    try {
      next = validate(body);
    } catch (error) {
      throw new HttpError(400, message(error));
    }
    const issue = modelChangeIssue(await readProject(projectFile), next, store.counts(), store.types());
    if (issue) throw new HttpError(409, issue);
    await saveProject(projectFile, next);
    store.rememberTypes(next.data, true);
    return next;
  }

  /** The project and the definition of one of its objects. @param {string} object */
  async function dataObject(object) {
    const project = await readProject(projectFile);
    if (!Object.hasOwn(project.data, object)) throw new HttpError(404, `Unknown object: ${object}.`);
    return { project, definition: project.data[object] };
  }

  /**
   * Validated values whose links each name an existing record of their target object.
   * @param {import("@chouket/weave").DataObject} definition
   * @param {unknown} values
   */
  function checkedRecord(definition, values) {
    let clean;
    try {
      clean = validateRecord(definition, values);
    } catch (error) {
      throw new HttpError(400, message(error));
    }
    for (const [key, field] of Object.entries(definition.fields)) {
      if (field.type !== "link" || !Object.hasOwn(clean, key)) continue;
      if (field.object === undefined || !store.get(field.object, String(clean[key])))
        throw new HttpError(400, `${field.label}: no such record`);
    }
    return clean;
  }

  /**
   * The record routes under `/api/records/:object` and `/api/records/:object/:id`.
   * @param {import("node:http").IncomingMessage} request
   * @param {import("node:http").ServerResponse} response
   * @param {string} object
   * @param {string | undefined} id
   */
  async function recordRoute(request, response, object, id) {
    const method = request.method;
    if (id === undefined && method === "GET") {
      const { definition } = await dataObject(object);
      const { records, total } = store.query(object, recordQuery(definition, searchParams(request)));
      response.setHeader("X-Total-Count", String(total));
      return sendJson(request, response, 200, records);
    }
    if (id === undefined && method === "POST") {
      const values = await readJson(request);
      const record = await exclusive(async () => {
        const { definition } = await dataObject(object);
        return store.create(object, checkedRecord(definition, values));
      });
      return sendJson(request, response, 201, record);
    }
    if (id === "counts" && method === "GET") {
      const { definition } = await dataObject(object);
      const params = searchParams(request);
      const query = recordQuery(definition, params);
      const key = params.get("field") ?? "";
      const field = Object.hasOwn(definition.fields, key) ? definition.fields[key] : undefined;
      if (!field || field.type !== "choice") throw new HttpError(400, `Not a choice field: ${key}.`);
      const counts = store.countBy(object, key, query);
      const options = field.options ?? [];
      return sendJson(
        request,
        response,
        200,
        Object.fromEntries(options.map((option) => [option, Object.hasOwn(counts, option) ? counts[option] : 0])),
      );
    }
    if (id === undefined) throw new HttpError(404, "Not found.");
    const noRecord = () => new HttpError(404, "No such record.");
    if (method === "GET") {
      await dataObject(object);
      const record = store.get(object, id);
      if (!record) throw noRecord();
      return sendJson(request, response, 200, record);
    }
    if (method === "PUT") {
      const values = await readJson(request);
      const record = await exclusive(async () => {
        const { definition } = await dataObject(object);
        if (!store.get(object, id)) throw noRecord();
        return store.update(object, id, checkedRecord(definition, values));
      });
      if (!record) throw noRecord();
      return sendJson(request, response, 200, record);
    }
    if (method === "DELETE") {
      await exclusive(async () => {
        const { project, definition } = await dataObject(object);
        if (!store.get(object, id)) throw noRecord();
        const linked = store.linking(linkSources(project, object), id);
        if (linked > 0)
          throw new HttpError(
            409,
            `${definition.label} is linked from ${linked} ${linked === 1 ? "record" : "records"}: it cannot be deleted.`,
          );
        store.remove(object, id);
      });
      return sendJson(request, response, 204);
    }
    throw new HttpError(404, "Not found.");
  }

  /**
   * @param {import("node:http").IncomingMessage} request
   * @param {import("node:http").ServerResponse} response
   * @param {string} path
   */
  async function api(request, response, path) {
    const method = request.method;
    if (method === "POST" && path === "/api/session") {
      const body = await readJson(request);
      const candidate = body && typeof body === "object" && "token" in body ? body.token : undefined;
      if (typeof candidate !== "string" || !isToken(candidate)) {
        await noteFailure(request, signInFailureLimit);
        throw new HttpError(401, "Wrong token.");
      }
      signInFailures.delete(addressOf(request));
      const id = randomBytes(32).toString("base64url");
      const time = now();
      sessions.set(sessionKey(id), { created: time, used: time });
      response.setHeader("Set-Cookie", `${cookie(id, request, trustProxy)}; Max-Age=${sessionLifetime / 1000}`);
      return sendJson(request, response, 204);
    }
    // A wrong bearer token is counted and delayed like a wrong sign-in token: the token is
    // the same secret on every route, so guessing it anywhere must cost the same.
    const bearer = /^Bearer (.+)$/i.exec(request.headers.authorization ?? "");
    if (bearer && !isToken(bearer[1])) await noteFailure(request, bearerFailureLimit);
    if (!authenticated(request)) throw new HttpError(401, "Sign in first.");

    if (path === "/api/session" && method === "DELETE") {
      for (const id of sessionIds(request)) sessions.delete(sessionKey(id));
      response.setHeader("Set-Cookie", cookie("", request, trustProxy) + "; Max-Age=0");
      return sendJson(request, response, 204);
    }
    if (path === "/api/project" && method === "GET") {
      return sendJson(request, response, 200, await readProject(projectFile));
    }
    if (path === "/api/project" && method === "PUT") {
      const body = await readJson(request);
      return sendJson(request, response, 200, await exclusive(() => saveChecked(body)));
    }
    const records = /^\/api\/records\/([^/]+)(?:\/([^/]+))?$/.exec(path);
    if (records) {
      let object, id;
      try {
        object = decodeURIComponent(records[1]);
        id = records[2] === undefined ? undefined : decodeURIComponent(records[2]);
      } catch {
        throw new HttpError(404, "Not found.");
      }
      return recordRoute(request, response, object, id);
    }
    throw new HttpError(404, "Not found.");
  }

  /**
   * @param {import("node:http").IncomingMessage} request
   * @param {import("node:http").ServerResponse} response
   * @param {string} path
   */
  async function client(request, response, path) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.setHeader("Allow", "GET, HEAD");
      return sendText(request, response, 405, "Method not allowed.");
    }
    const file = clientDir === undefined ? undefined : await clientFile(clientDir, path);
    if (!file) return sendText(request, response, 404, "Not found.");
    response.statusCode = 200;
    response.setHeader("Content-Type", contentTypes[extname(file)] ?? "application/octet-stream");
    response.setHeader("Cache-Control", "no-cache");
    response.end(await readFile(file));
  }

  const server = createServer((request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "no-referrer");
    // A <meta> policy cannot set frame-ancestors, so framing is refused here.
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    response.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    const target = request.url ?? "";
    const path = target.split("?", 1)[0];
    const isApi = path === "/api" || path.startsWith("/api/");
    // Defense in depth beside the client page's <meta> policy: a header can also set frame-ancestors.
    if (!isApi)
      response.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      );
    const handled = !target.startsWith("/")
      ? Promise.reject(new HttpError(400, "Bad request."))
      : isApi
        ? api(request, response, path)
        : client(request, response, path);
    handled.catch((error) => {
      if (!(error instanceof HttpError)) console.error(error);
      if (response.headersSent) return void response.destroy();
      const status = error instanceof HttpError ? error.status : 500;
      const text = error instanceof HttpError ? error.message : "The server failed.";
      if (isApi) sendJson(request, response, status, { error: text });
      else sendText(request, response, status, text);
    });
  });

  try {
    await new Promise((done, fail) => {
      server.once("error", fail);
      server.listen(port, host, () => {
        server.off("error", fail);
        done(undefined);
      });
    });
  } catch (error) {
    store.close();
    throw error;
  }
  const address = /** @type {import("node:net").AddressInfo} */ (server.address());
  const shown = address.family === "IPv6" ? `[${address.address}]` : address.address;
  /** @type {Promise<void> | undefined} */
  let closing;
  return {
    url: `http://${shown}:${address.port}`,
    close: () =>
      (closing ??= new Promise((done, fail) => {
        server.close((error) => {
          store.close();
          if (error) fail(error);
          else done();
        });
        server.closeIdleConnections();
      })),
  };
}

/**
 * The package's built client, `dist/client`: found from the package root, so it is the same
 * whether this module runs from the sources or from a bundled chunk in `dist/`.
 */
function builtClient() {
  let dir = dirname(fileURLToPath(import.meta.url));
  while (!existsSync(join(dir, "package.json")) && dirname(dir) !== dir) dir = dirname(dir);
  return join(dir, "dist", "client");
}

/** @param {unknown} error */
const message = (error) => (error instanceof Error ? error.message : String(error));

/** Every `weave_session` value of the Cookie header. @param {import("node:http").IncomingMessage} request */
function sessionIds(request) {
  const ids = [];
  for (const part of (request.headers.cookie ?? "").split(";")) {
    const separator = part.indexOf("=");
    if (separator > 0 && part.slice(0, separator).trim() === sessionCookie) ids.push(part.slice(separator + 1).trim());
  }
  return ids;
}

/**
 * The session cookie; `Secure` when a trusted HTTPS edge reported the request over HTTPS.
 * Without `trustProxy`, the client-suppliable `X-Forwarded-Proto` header is ignored.
 * @param {string} value
 * @param {import("node:http").IncomingMessage} request
 * @param {boolean} trustProxy
 */
function cookie(value, request, trustProxy) {
  const forwarded = trustProxy ? String(request.headers["x-forwarded-proto"] ?? "").split(",", 1)[0].trim().toLowerCase() : "";
  return `${sessionCookie}=${value}; HttpOnly; SameSite=Strict; Path=/${forwarded === "https" ? "; Secure" : ""}`;
}

/** The query string of a request. @param {import("node:http").IncomingMessage} request */
function searchParams(request) {
  const target = request.url ?? "";
  const mark = target.indexOf("?");
  return new URLSearchParams(mark < 0 ? "" : target.slice(mark + 1));
}

const defaultLimit = 100;
const maximumLimit = 500;

/**
 * The store query a record list asks for: `where.<field>=<value>`, `q=<text>` (searched in the
 * object's text fields), `sort=<field>` or `sort=-<field>` (`created`: the creation time),
 * `limit=<n>` (100 by default, at most 500) and `offset=<n>`. Field keys reach the store only once
 * found among the object's declared fields; other parameters are left to the caller.
 * @param {import("@chouket/weave").DataObject} definition
 * @param {URLSearchParams} params
 * @returns {import("./store.mjs").Query}
 */
function recordQuery({ fields }, params) {
  /** @param {string} key */
  const declared = (key) => Object.hasOwn(fields, key);
  /** @type {Record<string, string | number>} */
  const where = {};
  /** @type {import("./store.mjs").Query} */
  const query = {
    where,
    textFields: Object.keys(fields).filter((key) => fields[key].type === "text"),
    limit: defaultLimit,
  };
  const seen = new Set();
  for (const [name, text] of params) {
    if (seen.has(name)) throw new HttpError(400, `${name} is given more than once.`);
    seen.add(name);
    if (name.startsWith("where.")) {
      const key = name.slice("where.".length);
      if (!declared(key)) throw new HttpError(400, `Unknown field: ${key}.`);
      if (fields[key].type !== "number") where[key] = text;
      else {
        const number = Number(text);
        if (!text.trim() || !Number.isFinite(number)) throw new HttpError(400, `${fields[key].label}: must be a number.`);
        where[key] = number;
      }
    } else if (name === "q") query.q = text;
    else if (name === "sort") {
      const descending = text.startsWith("-");
      const key = descending ? text.slice(1) : text;
      if (key !== "created" && !declared(key)) throw new HttpError(400, `Unknown field: ${key}.`);
      query.sort = { field: key, direction: descending ? "desc" : "asc" };
    } else if (name === "limit") query.limit = Math.min(wholeNumber(name, text), maximumLimit);
    else if (name === "offset") query.offset = wholeNumber(name, text);
  }
  return query;
}

/** A whole number of at least 0 given as decimal digits. @param {string} name @param {string} text */
function wholeNumber(name, text) {
  const number = Number(text);
  if (!/^[0-9]+$/.test(text) || !Number.isSafeInteger(number))
    throw new HttpError(400, `${name} must be a whole number of at least 0.`);
  return number;
}

/**
 * Every link field that points to an object, as `{ object, field }`.
 * @param {import("@chouket/weave").Project} project
 * @param {string} target
 */
function linkSources(project, target) {
  /** @type {{ object: string; field: string }[]} */
  const sources = [];
  for (const [object, { fields }] of Object.entries(project.data))
    for (const [field, definition] of Object.entries(fields))
      if (definition.type === "link" && definition.object === target) sources.push({ object, field });
  return sources;
}

/**
 * Reads a JSON body of at most 1 MiB. The type and the declared length are checked before reading;
 * the size is counted while the body streams in and reading stops past the limit.
 * @param {import("node:http").IncomingMessage} request
 * @returns {Promise<unknown>}
 */
function readJson(request) {
  const type = String(request.headers["content-type"] ?? "").split(";", 1)[0].trim().toLowerCase();
  if (type !== "application/json") return Promise.reject(new HttpError(415, "The request body must be JSON."));
  const tooLarge = () => new HttpError(413, "The request body is larger than 1 MiB.");
  if (Number(request.headers["content-length"]) > bodyLimit) return Promise.reject(tooLarge());
  return new Promise((done, fail) => {
    /** @type {Buffer[]} */
    const chunks = [];
    let size = 0;
    const stop = () => {
      request.off("data", onData).off("end", onEnd).off("error", onError);
    };
    /** @param {Buffer} chunk */
    const onData = (chunk) => {
      size += chunk.length;
      if (size <= bodyLimit) return void chunks.push(chunk);
      stop();
      request.pause();
      fail(tooLarge());
    };
    const onEnd = () => {
      stop();
      try {
        done(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        fail(new HttpError(400, "The request body is not valid JSON."));
      }
    };
    const onError = () => {
      stop();
      fail(new HttpError(400, "The request body could not be read."));
    };
    request.on("data", onData).on("end", onEnd).on("error", onError);
  });
}

/**
 * The file a client path names, `index.html` for an unknown path, or nothing when the path leaves
 * the client folder (also through `..`, encoded separators, absolute paths or links) or there is no client.
 * @param {string} clientDir
 * @param {string} path Raw request path, still URL-encoded.
 */
async function clientFile(clientDir, path) {
  let decoded;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return undefined;
  }
  if (decoded.includes("\0")) return undefined;
  const root = resolve(clientDir);
  const inside = (/** @type {string} */ base, /** @type {string} */ file) => file === base || file.startsWith(base + sep);
  const requested = join(root, decoded);
  if (!inside(root, requested)) return undefined;
  let realRoot;
  try {
    realRoot = await realpath(root);
  } catch {
    return undefined;
  }
  for (const candidate of [requested, join(root, "index.html")]) {
    try {
      const real = await realpath(candidate);
      if (inside(realRoot, real) && (await stat(real)).isFile()) return real;
    } catch {}
  }
  return undefined;
}

/**
 * @param {import("node:http").IncomingMessage} request
 * @param {import("node:http").ServerResponse} response
 * @param {number} status
 * @param {unknown} [body]
 */
function sendJson(request, response, status, body) {
  response.statusCode = status;
  response.setHeader("Cache-Control", "no-store");
  if (body === undefined) return answer(request, response);
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  answer(request, response, JSON.stringify(body));
}

/**
 * @param {import("node:http").IncomingMessage} request
 * @param {import("node:http").ServerResponse} response
 * @param {number} status
 * @param {string} text
 */
function sendText(request, response, status, text) {
  response.statusCode = status;
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Content-Type", "text/plain; charset=utf-8");
  answer(request, response, text + "\n");
}

/**
 * Ends a response. When the request body was left unread (refused before or while reading it),
 * the answer goes out at once with its length and the connection closes after it; meanwhile the
 * rest of the body is read and dropped, never kept, up to `drainLimit` bytes and `drainTime` ms.
 * Closing at once would reset a client still sending, which may then lose the answer; a client
 * that sends beyond the bound is cut off. A declared length beyond `drainLimit` could never be
 * drained, and a client already gone has nothing left to send: both are closed at once.
 * @param {import("node:http").IncomingMessage} request
 * @param {import("node:http").ServerResponse} response
 * @param {string} [payload]
 */
function answer(request, response, payload) {
  if (request.complete) return void response.end(payload);
  if (request.destroyed) return void response.destroy();
  response.setHeader("Connection", "close");
  // Only a declared length can be beyond the drain: a body refused while streaming had none.
  if (Number(request.headers["content-length"]) > drainLimit) return void response.end(payload);
  const bytes = Buffer.from(payload ?? "", "utf8");
  response.setHeader("Content-Length", bytes.length);
  if (bytes.length) response.write(bytes);
  else response.flushHeaders();
  let drained = 0;
  /** @param {boolean} cut */
  const finish = (cut) => {
    clearTimeout(timer);
    request.off("data", onData).off("end", onEnd).off("error", onEnd).off("close", onEnd);
    response.end();
    if (cut) request.destroy();
  };
  /** @param {Buffer} chunk */
  const onData = (chunk) => {
    drained += chunk.length;
    if (drained > drainLimit) finish(true);
  };
  const onEnd = () => finish(request.destroyed);
  const timer = setTimeout(finish, drainTime, true);
  request.on("data", onData).on("end", onEnd).on("error", onEnd).on("close", onEnd);
  request.resume();
}
