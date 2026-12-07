import React, { useState } from "react";
import {
  ActionBar,
  Button,
  Choice,
  ChoiceGroup,
  Field,
  Form,
  Input,
  Section,
  Select,
  Text,
} from "@chouket/weave-ui/components";
import type {
  Block,
  GroupBlock,
  Project,
} from "../../packages/runtime/project";

export function ComposeBlocks({
  project,
  compose,
}: {
  project: Project;
  compose: (ids: ReadonlySet<string>, label: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [ids, setIds] = useState(new Set<string>());
  const [name, setName] = useState("");
  const blocks = project.blocks.filter((block) => block.type !== "group");
  if (blocks.length < 2) return null;
  if (!open)
    return <Button onClick={() => setOpen(true)}>Compose a block</Button>;

  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        compose(ids, name);
        setIds(new Set());
        setName("");
        setOpen(false);
      }}
    >
      <ChoiceGroup legend="Sections to group">
        {blocks.map((block) => (
          <Choice
            key={block.id}
            type="checkbox"
            title={block.title}
            checked={ids.has(block.id)}
            onChange={(event) => {
              const next = new Set(ids);
              if (event.target.checked) next.add(block.id);
              else next.delete(block.id);
              setIds(next);
            }}
          />
        ))}
      </ChoiceGroup>
      <Field label="Composed block name">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </Field>
      <ActionBar>
        <Button type="button" tone="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button
          tone="primary"
          type="submit"
          disabled={
            blocks.filter((block) => ids.has(block.id)).length < 2 ||
            !name.trim()
          }
        >
          Group the sections
        </Button>
      </ActionBar>
    </Form>
  );
}

export function GroupControls({
  project,
  placement,
  members,
  memberId,
  editMember,
  detach,
  variants,
  switchVariant,
  publishedPages,
}: {
  project: Project;
  placement: GroupBlock;
  members: Block[];
  memberId: string;
  editMember: (id: string) => void;
  detach?: (label: string) => void;
  variants: [string, string][];
  switchVariant: (id: string) => void;
  publishedPages: string[];
}) {
  const [name, setName] = useState("");
  const group = project.groups[placement.group];
  const consumers = project.blocks.filter(
    (block) => block.type === "group" && block.group === placement.group,
  );
  return (
    <Section id="block-inspector" title={group.label}>
      {detach && (
        <Text tone="muted">
          Instances in the project: {consumers.length} (
          {consumers
            .map(
              (block) =>
                block.title +
                " · section " +
                (project.blocks.indexOf(block) + 1),
            )
            .join(", ")}
          )
        </Text>
      )}
      {!detach && publishedPages.length > 0 && (
        <Text tone="muted">
          Pages published with this block: {publishedPages.join(", ")}.
        </Text>
      )}
      {!detach && variants.length > 1 && (
        <Field label="Block variant">
          <Select
            value={placement.group}
            options={variants.map(([value, label]) => ({ value, label }))}
            onChange={(event) => switchVariant(event.target.value)}
          />
        </Field>
      )}
      <Field label="Block section">
        <Select
          value={memberId}
          options={members.map(({ id, title }) => ({
            value: id,
            label: title,
          }))}
          onChange={(event) => editMember(event.target.value)}
        />
      </Field>
      {detach && (
        <Form
          onSubmit={(event) => {
            event.preventDefault();
            detach(name);
            setName("");
          }}
        >
          <Field label="Detached variant name">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </Field>
          <Button type="submit" disabled={!name.trim()}>
            Detach this block
          </Button>
        </Form>
      )}
    </Section>
  );
}
