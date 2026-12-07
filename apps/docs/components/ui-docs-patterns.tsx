import React, { useState } from "react";
import {
  ActionBar,
  Button,
  Card,
  Confirm,
  DetailList,
  EmptyState,
  Field,
  FieldHelp,
  Form,
  Grid,
  Input,
  ListRowButton,
  Notice,
  Section,
  StatusPill,
  Text,
} from "@chouket/weave-ui/components";
import type { Copy } from "./ui-docs-copy";

const email = "camille@example.invalid";

function RecordExample({ text }: { text: Copy }) {
  const [selected, setSelected] = useState(true);
  return (
    <Card>
      <Section title={text.record} level={3} description={text.recordHelp}>
        <ListRowButton
          title={text.person}
          subtitle={text.detail}
          pressed={selected}
          onClick={() => setSelected(!selected)}
        />
        {selected && (
          <DetailList
            label={text.detail}
            items={[{ label: text.email, value: email }]}
          />
        )}
      </Section>
    </Card>
  );
}

function FormExample({ text }: { text: Copy }) {
  const [saved, setSaved] = useState(false);
  return (
    <Card>
      <Section title={text.form} level={3} description={text.formHelp}>
        <Form
          onSubmit={(event) => {
            event.preventDefault();
            setSaved(true);
          }}
        >
          <Field label={text.email}>
            <Input
              type="email"
              required
              defaultValue={email}
              aria-describedby="example-email-help"
              onChange={() => setSaved(false)}
            />
          </Field>
          <FieldHelp id="example-email-help">{text.inputHelp}</FieldHelp>
          <ActionBar>
            <Button tone="primary" type="submit">
              {text.save}
            </Button>
          </ActionBar>
        </Form>
        {saved && (
          <Notice role="status" tone="success">
            {text.saved}
          </Notice>
        )}
      </Section>
    </Card>
  );
}

function ConfirmationExample({ text }: { text: Copy }) {
  const [confirm, setConfirm] = useState(false);
  const [archived, setArchived] = useState(false);
  return (
    <Card>
      <Section title={text.dialog} level={3} description={text.dialogHelp}>
        <ActionBar>
          <Button
            onClick={(event) => {
              event.currentTarget.focus();
              setConfirm(true);
            }}
          >
            {text.archive}
          </Button>
        </ActionBar>
        <Confirm
          open={confirm}
          heading={text.archiveTitle}
          description={text.archiveHelp}
          cancelLabel={text.cancel}
          onDismiss={() => setConfirm(false)}
          action={{
            label: text.archive,
            onSelect: () => {
              setArchived(true);
              setConfirm(false);
            },
          }}
        />
        {archived && (
          <Notice role="status" tone="success">
            {text.archived}
          </Notice>
        )}
      </Section>
    </Card>
  );
}

function EmptyExample({ text }: { text: Copy }) {
  const [created, setCreated] = useState(false);
  return (
    <Card>
      <Section title={text.empty} level={3} description={text.emptyHelp}>
        {created ? (
          <StatusPill tone="success">{text.created}</StatusPill>
        ) : (
          <EmptyState
            heading={text.emptyTitle}
            actions={
              <Button tone="primary" onClick={() => setCreated(true)}>
                {text.add}
              </Button>
            }
          >
            <Text>{text.emptyBody}</Text>
          </EmptyState>
        )}
      </Section>
    </Card>
  );
}

export function Patterns({ text }: { text: Copy }) {
  return (
    <Section id="patterns" title={text.patterns}>
      <Grid>
        <RecordExample text={text} />
        <FormExample text={text} />
        <ConfirmationExample text={text} />
        <EmptyExample text={text} />
      </Grid>
    </Section>
  );
}
