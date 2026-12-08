import React, { useMemo } from "react";
import { createRoot } from "react-dom/client";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "./ui-primitives.css";
import { Page, type RecordsAdapter } from "@chouket/weave-ui";
import type { Project } from "@chouket/weave";
import bookings from "../../../templates/bookings/weave.json";

const project = bookings as unknown as Project;
// A second copy with its own titles: each table is a region named by its title, and names must be unique on the page.
const refusingProject: Project = {
  ...project,
  blocks: project.blocks.map((block) =>
    block.type === "list" ? { ...block, title: "Refused bookings list" } : block,
  ),
};
const submit = async () => {};

/** An adapter that keeps the records in memory: the guide has no server. */
function memoryRecords(): RecordsAdapter {
  const rows: { id: string; values: Record<string, string> }[] = [];
  return {
    list: async () => rows.map((row) => ({ ...row })),
    create: async (_object, values) => {
      rows.push({ id: String(rows.length + 1), values });
    },
  };
}

const refusing: RecordsAdapter = {
  list: async () => [],
  create: async () => {
    throw new Error("The server refused the record.");
  },
};

export function DataBlockSpecimens() {
  const records = useMemo(memoryRecords, []);
  return (
    <>
      <h1>List and entry blocks</h1>
      <section aria-labelledby="data-blocks-heading">
        <h2 id="data-blocks-heading">Data blocks</h2>
        <Page project={project} submit={submit} records={records} />
      </section>
      <section aria-labelledby="data-blocks-refusing-heading">
        <h2 id="data-blocks-refusing-heading">Data blocks with a refusing server</h2>
        <Page project={refusingProject} submit={submit} records={refusing} />
      </section>
      <section aria-labelledby="data-blocks-none-heading">
        <h2 id="data-blocks-none-heading">Data blocks without records</h2>
        <Page project={project} submit={submit} />
      </section>
    </>
  );
}

createRoot(document.getElementById("specimens")!).render(<DataBlockSpecimens />);
