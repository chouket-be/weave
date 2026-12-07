import { useEffect, useState } from "react";
import {
  CodeBlock,
  Disclosure,
  Field,
  Input,
  Section,
  Stack,
  Status,
  Text,
} from "@chouket/weave-ui/components";
import api from "virtual:weave-api";

export function normalizeSearch(value: string) {
  return value.toLocaleLowerCase("en").normalize("NFD").replace(/\p{M}/gu, "");
}

export function searchApi(terms: string[]) {
  return api
    .map(({ entries, ...group }) => ({
      ...group,
      entries: entries.filter(({ name, kind, description }) => {
        const text = normalizeSearch(
          `${name} ${kind} ${group.path} ${description}`,
        );
        return terms.every((term) => text.includes(term));
      }),
    }))
    .filter(({ entries }) => entries.length > 0);
}

export function ApiReference() {
  const [query, setQuery] = useState("");
  const filtered = searchApi(normalizeSearch(query).trim().split(/\s+/));
  const active = query.trim().length > 0;

  useEffect(() => {
    function revealAnchor() {
      const id = location.hash.slice(1);
      if (!id.startsWith("api-")) return;
      const entry = document.getElementById(id);
      if (!entry) return;
      for (
        let ancestor = entry.parentElement;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
      }
      const signature = entry.querySelector("details");
      if (signature) signature.open = true;
      entry.scrollIntoView();
    }

    revealAnchor();
    window.addEventListener("hashchange", revealAnchor);
    return () => window.removeEventListener("hashchange", revealAnchor);
  }, []);

  return (
    <Stack>
      <Field label="Filter exports">
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </Field>
      {active && (
        <Status role="status">
          {filtered.length
            ? `${filtered.reduce((count, group) => count + group.entries.length, 0)} result(s)`
            : "No export found"}
        </Status>
      )}
      {filtered.map(({ id, path, entries }) => {
        const items = entries.map((entry) => (
          <div className="ck-ui-section" id={entry.id} key={entry.id}>
            <Disclosure
              summary={
                <>
                  <code>{entry.name}</code>{" "}
                  <Text as="span" tone="muted">
                    {entry.kind}
                  </Text>
                </>
              }
            >
              {entry.description && <Text>{entry.description}</Text>}
              <CodeBlock label={`Signature de ${entry.name}`}>
                {entry.signature}
              </CodeBlock>
            </Disclosure>
          </div>
        ));
        return active ? (
          <Section key={id} title={<code>{path}</code>} level={3}>
            {items}
          </Section>
        ) : (
          <Disclosure
            key={id}
            summary={
              <>
                <code>{path}</code>{" "}
                <Text as="span" tone="muted">
                  {entries.length} exports
                </Text>
              </>
            }
          >
            {items}
          </Disclosure>
        );
      })}
    </Stack>
  );
}
