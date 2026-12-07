import React, { useState } from "react";
import {
  Button,
  Icon,
  IconButton,
  Pending,
  Progress,
  StatusPill,
  Tabs,
  type PillTone,
} from "@chouket/weave-ui/components";

const statuses: readonly [PillTone, string][] = [
  ["accent", "New"],
  ["petrol", "In progress"],
  ["success", "Confirmed"],
  ["warning", "Missing document"],
  ["muted", "Cancelled"],
  ["ink", "Archived"],
];

export function FeedbackSpecimens() {
  const [pending, setPending] = useState(false);
  const [details, setDetails] = useState(true);
  const contacts = new URLSearchParams(location.search).get("view") === "contacts";
  return (
    <section aria-labelledby="feedback-heading">
      <header>
        <h2 id="feedback-heading">Navigation and progress</h2>
        <IconButton
          icon="close"
          label="Close the summary"
          disabled={!details}
          onClick={() => setDetails(false)}
        />
      </header>
      <Tabs
        label="Contact views"
        views={[
          { href: "?view=requests", label: "Requests", current: !contacts },
          { href: "?view=contacts", label: "Contacts", current: contacts },
        ]}
      />
      {details && (
        <div className="feedback-specimen">
          <div className="feedback-statuses">
            {statuses.map(([tone, label]) => (
              <StatusPill key={tone} tone={tone} dashed={tone === "petrol"} struck={tone === "muted"}>
                {label}
              </StatusPill>
            ))}
          </div>
          <div>
            <p>Deposit paid · 65%</p>
            <Progress value={0.65} label="Deposit paid" />
          </div>
          <div>
            <Button
              className="feedback-trigger"
              aria-busy={pending}
              onClick={() => setPending(!pending)}
            >
              <Icon name="search" size={18} />
              {pending ? "Stop searching" : "Search requests"}
              <Pending pending={pending} />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
