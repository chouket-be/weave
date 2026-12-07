// An outside application: it only knows the published packages.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { validate, validatePublication } from "@chouket/weave";
import { Page } from "@chouket/weave-ui";
import { Button, Disclosure, Field, Input, Stack, Text } from "@chouket/weave-ui/components";
import { tokens } from "@chouket/weave-tokens";
import logo from "@chouket/weave-brand/vector/chouket-mark.svg";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";

const project = validatePublication(
  validate({
    version: 3,
    name: "Smoke test",
    actions: [{ id: "contact.submit", label: "Send" }],
    groups: {},
    flows: {
      send: {
        action: "contact.submit",
        connections: { submitted: "action", success: "confirmation", failure: "error" },
        feedback: { confirmation: "Sent.", error: "Sending failed." },
      },
    },
    components: {
      intro: { type: "text", label: "Text", editable: ["title", "body"] },
      contactForm: { type: "form", label: "Contact form", editable: ["title", "button"] },
    },
    blocks: [
      { id: "intro", type: "text", component: "intro", title: "Hello from Weave", body: "Rendered from the npm packages." },
      { id: "contact", type: "form", component: "contactForm", flow: "send", title: "Your message", button: "Send message" },
    ],
  }),
);

function App() {
  return (
    <main className="ck-ui" data-accent={tokens.palette ? "ok" : "missing"}>
      <img src={logo} alt="Chouket" width={48} height={48} />
      <Page project={project} submit={async () => {}} />
      <Stack>
        <Field label="Name">
          <Input name="name" />
        </Field>
        <Button tone="primary">Save</Button>
        <Disclosure summary="More detail">
          <Text>Optional detail.</Text>
        </Disclosure>
      </Stack>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
