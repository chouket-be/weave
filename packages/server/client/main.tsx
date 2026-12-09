// The browser client of the Weave server: signs in with the token, then renders the project
// with its records. It talks only to the server that served it (strict self-only CSP). The
// address holds the screen and the record shown, as `?screen=<id>&record=<id>`.
import React, { StrictMode, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Project } from "@chouket/weave";
import { Page, type RecordQuery, type RecordsAdapter, type Route, type StoredRecord } from "@chouket/weave-ui";
import { ActionBar, Button, Card, Field, Form, Input, Notice, PageHead, Stack } from "@chouket/weave-ui/components";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "./app.css";

/** Every visible text of the client. */
const labels = {
  signInTitle: "Sign in",
  signInLead: "Enter the access token of this application.",
  token: "Access token",
  signIn: "Sign in",
  signingIn: "Signing in…",
  loading: "Loading…",
  signedOut: "Your session has ended. Sign in again.",
  signOut: "Sign out",
  signingOut: "Signing out…",
  unavailable: "The application is not available. Try again later.",
  failed: "The server did not answer.",
};

type State =
  | { status: "loading" }
  | { status: "signed-out"; error?: string }
  | { status: "ready"; project: Project }
  | { status: "failed"; error: string };

/** The `{ error }` message of a refused request, or a general one. */
async function refusal(response: Response) {
  const body: unknown = await response.json().catch(() => undefined);
  const error = body && typeof body === "object" && "error" in body ? body.error : undefined;
  return typeof error === "string" && error ? error : labels.unavailable;
}

/** Sends a request to the server; a network failure becomes an Error with a visible message. */
async function request(path: string, init?: RequestInit) {
  try {
    return await fetch(path, { credentials: "same-origin", cache: "no-store", ...init });
  } catch {
    throw new Error(labels.failed);
  }
}

// The server runs no project code: a form block's flow ends on its failure feedback.
const submit = async () => {
  throw new Error("This server runs no actions.");
};

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/**
 * The route an address asks for: its screen when the project has it, else the first screen, without a record;
 * nothing when the project has no screen.
 */
function addressRoute(project: Project, search: string): Route | undefined {
  const params = new URLSearchParams(search);
  const screen = params.get("screen");
  if (screen !== null && Object.hasOwn(project.screens, screen)) {
    const record = params.get("record");
    return record ? { screen, record } : { screen };
  }
  const first = Object.keys(project.screens)[0];
  return first === undefined ? undefined : { screen: first };
}

/** The address of a route, as `Page` writes it on its links. */
function routeAddress(route: Route) {
  const params = new URLSearchParams({ screen: route.screen });
  if (route.record !== undefined) params.set("record", route.record);
  return "?" + params.toString();
}

function SignIn({ error, onSignedIn }: { error?: string; onSignedIn: () => void }) {
  const [sending, setSending] = useState(false);
  const [refused, setRefused] = useState(error);
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const token = String(new FormData(form).get("token") ?? "");
    setSending(true);
    setRefused(undefined);
    try {
      const response = await request("/api/session", json({ token }));
      if (!response.ok) throw new Error(await refusal(response));
      onSignedIn();
    } catch (failure) {
      form.reset();
      setRefused(failure instanceof Error ? failure.message : String(failure));
      setSending(false);
    }
  }
  return (
    <Stack>
      <PageHead title={labels.signInTitle} lead={labels.signInLead} />
      <Card>
        <Form onSubmit={send} aria-busy={sending || undefined}>
          <Field label={labels.token}>
            <Input name="token" type="password" autoComplete="current-password" required autoFocus />
          </Field>
          <ActionBar>
            <Button tone="primary" type="submit" disabled={sending}>
              {sending ? labels.signingIn : labels.signIn}
            </Button>
          </ActionBar>
          <div role="alert">{refused && <Notice tone="danger">{refused}</Notice>}</div>
        </Form>
      </Card>
    </Stack>
  );
}

function App() {
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const response = await request("/api/project");
      if (response.status === 401) return setState({ status: "signed-out" });
      if (!response.ok) throw new Error(await refusal(response));
      setState({ status: "ready", project: (await response.json()) as Project });
    } catch (error) {
      setState({ status: "failed", error: error instanceof Error ? error.message : String(error) });
    }
  }, []);
  useEffect(() => void load(), [load]);

  // A refused session during use sends the visitor back to sign-in.
  const records = useMemo<RecordsAdapter>(() => {
    // `missing` lets a 404 through, for a record that does not exist.
    async function call(path: string, init?: RequestInit, missing = false) {
      const response = await request(path, init);
      if (missing && response.status === 404) return response;
      if (response.status === 401) {
        setState({ status: "signed-out", error: labels.signedOut });
        throw new Error(labels.signedOut);
      }
      if (!response.ok) throw new Error(await refusal(response));
      return response;
    }
    const path = (object: string, id?: string) =>
      "/api/records/" + encodeURIComponent(object) + (id === undefined ? "" : "/" + encodeURIComponent(id));
    // The query string of a list or counts request, as the server reads it.
    const search = (query: RecordQuery = {}, extra: Record<string, string> = {}) => {
      const params = new URLSearchParams(extra);
      for (const [key, value] of Object.entries(query.where ?? {})) params.set("where." + key, value);
      if (query.q) params.set("q", query.q);
      if (query.sort) params.set("sort", query.sort);
      if (query.limit !== undefined) params.set("limit", String(query.limit));
      if (query.offset !== undefined) params.set("offset", String(query.offset));
      const text = params.toString();
      return text ? "?" + text : "";
    };
    const send = (method: string, values: Record<string, string>): RequestInit => ({ ...json(values), method });
    return {
      list: async (object, query) => {
        const response = await call(path(object) + search(query));
        const records = (await response.json()) as StoredRecord[];
        // Without the header, the records returned are all there is.
        const header = response.headers.get("X-Total-Count");
        const total = header === null ? NaN : Number(header);
        return { records, total: Number.isFinite(total) ? total : records.length };
      },
      get: async (object, id) => {
        const response = await call(path(object, id), undefined, true);
        return response.status === 404 ? null : ((await response.json()) as StoredRecord);
      },
      create: async (object, values) => (await (await call(path(object), json(values))).json()) as StoredRecord,
      update: async (object, id, values) =>
        (await (await call(path(object, id), send("PUT", values))).json()) as StoredRecord,
      remove: async (object, id) => void (await call(path(object, id), { method: "DELETE" })),
      counts: async (object, field, query) =>
        (await (await call(path(object, "counts") + search({ q: query?.q, where: query?.where }, { field }))).json()) as Record<
          string,
          number
        >,
    };
  }, []);

  useEffect(() => {
    if (state.status === "ready") document.title = state.project.name;
  }, [state]);

  // The address is the route: a navigation adds a history entry, back and forward restore it.
  const [search, setSearch] = useState(() => window.location.search);
  useEffect(() => {
    const restore = () => setSearch(window.location.search);
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const navigate = useCallback((next: Route) => {
    const address = routeAddress(next);
    if (address !== window.location.search) window.history.pushState(null, "", address);
    setSearch(window.location.search);
  }, []);
  const route = state.status === "ready" ? addressRoute(state.project, search) : undefined;

  // Signing out ends the session on the server; until it answers, the page stays as it is.
  const [leaving, setLeaving] = useState<{ sending: boolean; error?: string }>({ sending: false });
  async function signOut() {
    if (leaving.sending) return;
    setLeaving({ sending: true });
    try {
      const response = await request("/api/session", { method: "DELETE" });
      if (!response.ok && response.status !== 401) throw new Error(await refusal(response));
      setLeaving({ sending: false });
      setState({ status: "signed-out" });
    } catch (error) {
      setLeaving({ sending: false, error: error instanceof Error ? error.message : String(error) });
    }
  }

  return (
    <main className="ck-ui weave-server-app">
      {state.status === "loading" ? (
        <p role="status">{labels.loading}</p>
      ) : state.status === "signed-out" ? (
        <SignIn key={state.error ?? ""} error={state.error} onSignedIn={load} />
      ) : state.status === "failed" ? (
        <Notice tone="danger" role="alert">
          {state.error}
        </Notice>
      ) : (
        <Stack>
          <ActionBar>
            <Button tone="ghost" onClick={signOut} disabled={leaving.sending}>
              {leaving.sending ? labels.signingOut : labels.signOut}
            </Button>
          </ActionBar>
          <div role="alert">{leaving.error && <Notice tone="danger">{leaving.error}</Notice>}</div>
          <PageHead title={state.project.name} />
          <Page
            project={state.project}
            submit={submit}
            records={records}
            route={route}
            onNavigate={navigate}
            routeHref={routeAddress}
          />
        </Stack>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
