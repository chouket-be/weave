import React, { useState } from "react";
import {
  DetailList,
  FilterBar,
  ListRowButton,
  Section,
  SplitView,
  Stack,
  StatusPill,
  Text,
} from "@chouket/weave-ui/components";
import { ArchiveRequest } from "./archive-request";

const labels = {
  en: {
    title: "Service requests",
    lead: "Select a request to open its record.",
    list: "Request list",
    record: "Request record",
    back: "Back to requests",
    filters: "Filter requests",
    all: "All requests",
    new: "New requests",
    archive: "Archived requests",
    empty: "There are no requests in this view.",
    email: "Email address",
    state: "Status",
    open: "New",
    archived: "Archived",
  },
};

const initialRequests = [
  {
    id: "lou",
    name: "Lou Martin",
    email: "lou@example.invalid",
    archived: false,
  },
  {
    id: "noor",
    name: "Noor Simon",
    email: "noor@example.invalid",
    archived: false,
  },
];

export function RequestsScreen({
  language = "en",
  embedded = false,
}: {
  language?: keyof typeof labels;
  embedded?: boolean;
}) {
  const text = labels[language];
  const [requests, setRequests] = useState(initialRequests);
  const [selected, setSelected] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const filter = new URLSearchParams(location.search).get("request");
  const groups = {
    all: requests,
    new: requests.filter((request) => !request.archived),
    archive: requests.filter((request) => request.archived),
  };
  const current = filter === "new" || filter === "archive" ? filter : "all";
  const visible = groups[current];
  const record =
    requests.find((request) => request.id === selected) ?? visible[0];

  async function archive() {
    // Replace this local update with the module's server command.
    setRequests((current) =>
      current.map((request) =>
        request.id === record?.id ? { ...request, archived: true } : request,
      ),
    );
  }

  return (
    <Section
      id="requests-example"
      title={text.title}
      level={embedded ? 4 : 1}
      description={text.lead}
    >
      <SplitView
        listLabel={text.list}
        detailLabel={text.record}
        backLabel={text.back}
        detailOpen={detailOpen}
        onBack={() => setDetailOpen(false)}
        list={
          <Stack compact>
            <FilterBar
              label={text.filters}
              filters={(["all", "new", "archive"] as const).map((key) => ({
                href: "?request=" + key + "#requests-example",
                label: text[key],
                count: groups[key].length,
                current: key === current,
              }))}
            />
            {visible.length === 0 && <Text>{text.empty}</Text>}
            {visible.map((request) => (
              <ListRowButton
                key={request.id}
                title={request.name}
                side={
                  <StatusPill tone={request.archived ? "muted" : "accent"}>
                    {request.archived ? text.archived : text.open}
                  </StatusPill>
                }
                pressed={request.id === record?.id}
                onClick={() => {
                  setSelected(request.id);
                  setDetailOpen(true);
                }}
              />
            ))}
          </Stack>
        }
        detail={
          record && (
            <Section title={record.name} level={embedded ? 5 : 2}>
              <DetailList
                items={[
                  { label: text.email, value: record.email },
                  {
                    label: text.state,
                    value: record.archived ? text.archived : text.open,
                  },
                ]}
              />
              <ArchiveRequest
                key={record.id}
                language={language}
                archived={record.archived}
                onArchive={archive}
              />
            </Section>
          )
        }
      />
    </Section>
  );
}
