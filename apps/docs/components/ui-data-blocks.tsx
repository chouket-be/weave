import React, { useMemo } from "react";
import { createRoot } from "react-dom/client";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "@chouket/weave-ui/documentation.css";
import "./ui-primitives.css";
import { DocumentLayout, PageHead } from "@chouket/weave-ui/components";
import { docsPath } from "../paths";
import { SiteTools, siteBrand, siteLinks, siteStatus } from "../site";
import { Page, type RecordsAdapter } from "@chouket/weave-ui";
import { validate, type Project } from "@chouket/weave";
import bookings from "../../../templates/bookings/weave.json";

// The template is stored in an earlier format: validate normalizes it to the current one.
const template = validate(structuredClone(bookings));
const placements = template.screens.main!.blocks;
// The template plus a number field, to show that decimals are accepted.
const project: Project = {
  ...template,
  data: {
    booking: {
      ...template.data.booking!,
      fields: {
        ...template.data.booking!.fields,
        deposit: { label: "Deposit", type: "number" },
      },
    },
  },
  screens: {
    main: {
      ...template.screens.main!,
      blocks: placements.map((block) =>
        block.type === "list"
          ? { ...block, columns: [...block.columns, "deposit"] }
          : block.type === "entry"
            ? { ...block, fields: [...block.fields, "deposit"] }
            : block,
      ),
    },
  },
};
// A second copy with its own titles: each table is a region named by its title, and names must be unique on the page.
const refusingProject: Project = {
  ...project,
  screens: {
    main: {
      ...project.screens.main!,
      blocks: project.screens.main!.blocks.map((block) =>
        block.type === "list" ? { ...block, title: "Refused bookings list" } : block,
      ),
    },
  },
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
      <PageHead
        title="List and entry blocks"
        lead="Page renders the list and entry blocks of a project against a records adapter. These specimens use the bookings template and an adapter that keeps its records in memory."
        editorial
      />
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

createRoot(document.getElementById("ui-data-blocks")!).render(
  <DocumentLayout
    brand={siteBrand}
    status={siteStatus}
    navigationLabel="Documentation"
    skipLabel="Skip to content"
    links={siteLinks(docsPath("/components/ui-data-blocks.html"))}
    tools={<SiteTools />}
    aside={null}
  >
    <div id="specimens">
      <DataBlockSpecimens />
    </div>
  </DocumentLayout>,
);
