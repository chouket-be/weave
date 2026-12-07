import React, { useState } from "react";
import {
  Button,
  Field,
  Form,
  Inline,
  Input,
  Link,
  Select,
} from "@chouket/weave-ui/components";

export type SitePage = { slug: string; groups: string[] };

export function pageLabel(slug: string) {
  return slug || "Home";
}

export function editAddress(slug: string) {
  return slug ? "/edit?page=" + encodeURIComponent(slug) : "/edit";
}

export function SitePages({
  pages,
  slug,
  create,
}: {
  pages: SitePage[];
  slug: string;
  create: (slug: string) => void;
}) {
  const [name, setName] = useState("");
  return (
    <section aria-label="Site pages">
      <Inline>
        <Field label="Page to edit" inline>
          <Select
            value={slug}
            options={pages.map((page) => ({
              value: page.slug,
              label: pageLabel(page.slug),
            }))}
            onChange={(event) =>
              location.assign(editAddress(event.target.value))
            }
          />
        </Field>
        <Form
          onSubmit={(event) => {
            event.preventDefault();
            create(name.trim());
          }}
        >
          <Inline>
            <Field label="New page address" inline>
              <Input
                value={name}
                placeholder="callback-request"
                onChange={(event) => setName(event.target.value)}
                required
              />
            </Field>
            <Button type="submit">Create the page</Button>
          </Inline>
        </Form>
        <Link href={"/" + slug} target="_blank" rel="noreferrer">
          Open the published page
        </Link>
      </Inline>
    </section>
  );
}
