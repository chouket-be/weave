import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  Checkbox,
  Confirm,
  ConfirmItem,
  ConfirmList,
  Dialog,
  EmptyState,
  Field,
  Input,
  Link,
  Notice,
  Select,
  Status,
  Switch,
  Textarea,
  ViewSwitcher,
} from "@chouket/weave-ui/components";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "./ui-primitives.css";
import { FeedbackSpecimens } from "./ui-feedback";
import { RecordSpecimens } from "./ui-records";
import { PageSpecimens } from "./ui-page-components";

const views = ["Interface", "Interactions", "Preview"] as const;
type AccessExample = {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  pending?: boolean;
  invalid?: boolean;
  detail?: string;
};

const initialAccess: AccessExample[] = [
  { id: "contact", label: "Contact access", checked: false },
  { id: "site", label: "Site access", checked: true },
  {
    id: "team",
    label: "Team access",
    checked: true,
    disabled: true,
    detail: "Included with this role.",
  },
  {
    id: "settings",
    label: "Settings access",
    checked: false,
    disabled: true,
    detail: "Administrators only.",
  },
  {
    id: "statistics",
    label: "Statistics access",
    checked: true,
    pending: true,
    detail: "Saving…",
  },
  {
    id: "reports",
    label: "Reports access",
    checked: false,
    invalid: true,
    detail: "Could not save. Try again.",
  },
];

function SwitchSpecimens() {
  const [access, setAccess] = useState(initialAccess);
  return (
    <section aria-labelledby="access-heading">
      <h2 id="access-heading">Module access</h2>
      <ul className="access-list">
        {access.map(({ id, label, checked, disabled, pending, invalid, detail }) => (
          <li key={id}>
            <div>
              <strong>{label}</strong>
              {detail && <small id={id + "-help"}>{detail}</small>}
            </div>
            <Switch
              label={label}
              checked={checked}
              disabled={disabled}
              pending={pending}
              aria-invalid={invalid}
              aria-describedby={detail ? id + "-help" : undefined}
              onCheckedChange={(checked) =>
                setAccess((current) =>
                  current.map((entry) =>
                    entry.id === id
                      ? { ...entry, checked, invalid: undefined, detail: undefined }
                      : entry,
                  ),
                )
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Specimens() {
  const [view, setView] = useState<(typeof views)[number]>("Interface");
  const [reply, setReply] = useState("");
  const [dialog, setDialog] = useState<
    "details" | "confirm" | "access" | "blocked" | null
  >(null);
  return (
    <>
      <header>
        <h1>Chouket UI components</h1>
        <Button
          onClick={() => {
            const root = document.documentElement;
            root.dataset.theme =
              root.dataset.theme === "dark" ? "light" : "dark";
          }}
        >
          Switch theme
        </Button>
      </header>
      <ViewSwitcher
        label="Work views"
        items={views}
        value={view}
        onChange={setView}
      />
      <section>
        <h2>Request properties</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setReply("Draft saved.");
          }}
        >
          <Field label="Title">
            <Input defaultValue="Your request" required />
          </Field>
          <Field
            label="Email address"
            id="reply-email"
            help="We reply to this address."
            error="Check the reply address."
          >
            <Input type="email" placeholder="camille@example.invalid" />
          </Field>
          <Field label="Time slot">
            <Select defaultValue="morning">
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
            </Select>
          </Field>
          <Field label="Message">
            <Textarea
              rows={2}
              defaultValue="Hello, I would like a call back."
            />
          </Field>
          <Checkbox label="Simulate a failure" />
          <div className="actions">
            <Button tone="primary" type="submit">
              Save draft
            </Button>
            <Button disabled>Publish</Button>
          </div>
        </form>
        <div role="status">
          {reply && <Status tone="success">{reply}</Status>}
        </div>
      </section>
      <section>
        <EmptyState actions={<Button tone="primary">Open project</Button>}>
          <p>No open project. Choose the folder that contains your weave.json file.</p>
        </EmptyState>
      </section>
      <section>
        <h2 id="dialog-heading">Dialog and confirmation</h2>
        <div className="actions">
          <Button onClick={() => setDialog("details")}>
            View draft
          </Button>
          <Button onClick={() => setDialog("confirm")}>Close draft</Button>
          <Button onClick={() => setDialog("access")}>Remove access</Button>
          <Button onClick={() => setDialog("blocked")}>Delete property</Button>
        </div>
        <p className="danger-links">
          <Link tone="danger" href="#dialog-heading">
            Remove the time slot
          </Link>
          <button
            type="button"
            className="ck-ui-link"
            data-tone="danger"
            onClick={() => setDialog("confirm")}
          >
            Delete the draft
          </button>
        </p>
        <Dialog
          open={dialog === "details"}
          heading="Call-back draft"
          description="The request will be sent for the chosen slot."
          onDismiss={() => setDialog(null)}
          actions={<Button onClick={() => setDialog(null)}>Close</Button>}
        >
          <Notice tone="warning">Unsaved changes</Notice>
        </Dialog>
        <Confirm
          open={dialog === "confirm"}
          heading="Close the draft?"
          description="Save your changes to resume this draft later."
          onDismiss={() => setDialog(null)}
          cancelLabel="Cancel"
          alternative={{
            label: "Close without saving",
            tone: "danger",
            onSelect: () => setDialog(null),
          }}
          action={{
            label: "Save and close",
            onSelect: () => {
              setReply("Draft saved.");
              setDialog(null);
            },
          }}
        />
        <Confirm
          open={dialog === "access"}
          heading="Remove Camille Laurent's access?"
          onDismiss={() => setDialog(null)}
          cancelLabel="Keep access"
          cancelTone="outline"
          action={{
            label: "Remove access",
            tone: "danger",
            onSelect: () => setDialog(null),
          }}
        >
          <ConfirmList label="What changes">
            <ConfirmItem label="Access">
              Removed from the two modules they use
            </ConfirmItem>
            <ConfirmItem label="Their history">
              Kept, without their name
            </ConfirmItem>
            <ConfirmItem label="Open requests reassigned to you" />
          </ConfirmList>
        </Confirm>
        <Confirm
          open={dialog === "blocked"}
          heading="Delete the property?"
          description="Two bookings still use it. Move them before deleting it."
          onDismiss={() => setDialog(null)}
          cancelLabel="Cancel"
          cancelTone="outline"
          action={{
            label: "Open the bookings",
            href: "#records-heading",
            onSelect: () => setDialog(null),
          }}
        />
      </section>
      <SwitchSpecimens />
      <FeedbackSpecimens />
      <RecordSpecimens />
      <PageSpecimens />
    </>
  );
}
createRoot(document.getElementById("specimens")!).render(<Specimens />);
