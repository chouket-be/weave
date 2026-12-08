// The browser client of the Weave server: signs in with the token, then renders the project
// with its records. It talks only to the server that served it (strict self-only CSP).
import React, { StrictMode, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Project } from "@chouket/weave";
import { Page, type RecordsAdapter } from "@chouket/weave-ui";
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
    async function call(path: string, init?: RequestInit) {
      const response = await request(path, init);
      if (response.status === 401) {
        setState({ status: "signed-out", error: labels.signedOut });
        throw new Error(labels.signedOut);
      }
      if (!response.ok) throw new Error(await refusal(response));
      return response;
    }
    const path = (object: string) => "/api/records/" + encodeURIComponent(object);
    return {
      list: async (object) => (await (await call(path(object))).json()) as Awaited<ReturnType<RecordsAdapter["list"]>>,
      create: async (object, values) => void (await call(path(object), json(values))),
    };
  }, []);

  useEffect(() => {
    if (state.status === "ready") document.title = state.project.name;
  }, [state]);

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
          <Page project={state.project} submit={submit} records={records} />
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
